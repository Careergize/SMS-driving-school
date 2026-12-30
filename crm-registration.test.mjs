import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { renderDashboard } from './crm-dashboard.mjs'
import { sealSession } from './staff-session.mjs'
import { handlePortal } from './staff-portal.mjs'

const registration = { id: 7, name: 'Applicant', phone: '1234567890', email: '', programme: 'Manual', message: 'Student registration request\nDate of birth: 1994-07-26', status: 'new', created_at: '2026-12-20T00:00:00Z' }
const api = async path => {
  if (path === '/api/auth/me/') return { role: 'manager' }
  if (path.startsWith('/api/branches/')) return [{ code: 'VCH', name: 'Vanchiyoor' }]
  if (path.startsWith('/api/students/')) return []
  if (path === '/api/enquiries/') return [registration, { ...registration, id: 8, status: 'rejected', rejection_reason: '<Duplicate>' }]
  throw new Error(path)
}

test('pending registrations require a rejection reason and completed history preserves it safely', async () => {
  const students = await renderDashboard(new URLSearchParams({ tab: 'students' }), api, 'staff')
  assert.match(students, /tab=enquiries/)
  assert.doesNotMatch(students, /reject=7/)
  const enquiries = await renderDashboard(new URLSearchParams({ tab: 'enquiries' }), api, 'staff')
  assert.match(enquiries, /reject=7/)
  assert.match(enquiries, /name="reason" required maxlength="1000"/)
  assert.doesNotMatch(enquiries, /reject=8/)
  const completed = await renderDashboard(new URLSearchParams('tab=enquiries&enquiry-view=completed'), api, 'staff')
  assert.match(completed, /Rejected/)
  assert.match(completed, /Rejection reason:<\/strong> &lt;Duplicate&gt;/)
  assert.match(completed, /Completed \(1\)/)
})

test('portal sends rejection reason to the protected backend action', async () => {
  process.env.SMS_SESSION_SECRET = 'registration-test-secret-with-at-least-32-characters'
  process.env.SMS_PUBLIC_ORIGIN = 'https://www.smsdrivingschools.com'
  const realFetch = globalThis.fetch
  const writes = []
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith('/api/auth/me/')) return Response.json({ role: 'manager' })
    writes.push({ url: String(url), data: JSON.parse(options.body) })
    return Response.json({ status: 'rejected' })
  }
  const server = createServer((request, response) => handlePortal('/dashboard', request, response).catch(error => response.writeHead(500).end(error.message)))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const response = await realFetch(`http://127.0.0.1:${server.address().port}/dashboard?tab=students&reject=7`, {
      method: 'POST', redirect: 'manual',
      headers: { Origin: process.env.SMS_PUBLIC_ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded', Cookie: `sms_staff=${sealSession({ apiToken: 'test', username: 'staff', expiry: Date.now() + 60000 })}` },
      body: new URLSearchParams({ reason: '  Duplicate application  ' }),
    })
    assert.equal(response.status, 303)
    assert.equal(response.headers.get('location'), '/dashboard?tab=students&rejected=1')
    assert.ok(writes[0].url.endsWith('/api/enquiries/7/reject/'))
    assert.deepEqual(writes[0].data, { reason: 'Duplicate application' })
  } finally {
    globalThis.fetch = realFetch
    await new Promise(resolve => server.close(resolve))
    delete process.env.SMS_SESSION_SECRET
    delete process.env.SMS_PUBLIC_ORIGIN
  }
})
