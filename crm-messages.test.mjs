import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { renderDashboard } from './crm-dashboard.mjs'
import { renderStudentLessons } from './crm-calendar.mjs'
import { canAccessDashboard } from './staff-roles.mjs'
import { sealSession } from './staff-session.mjs'
import { handlePortal } from './staff-portal.mjs'
import { matchesRecipient } from './public/dricub-assets/recipient-picker.mjs'

test('every staff role can compose an individual message with a fee reminder template', async () => {
  for (const role of ['manager', 'instructor', 'reception']) {
    const api = async path => {
      if (path === '/api/auth/me/') return { role, branch_id: 'one' }
      if (path.startsWith('/api/students/?')) return [{ id: 7, name: '<Learner>', code: 'S7', branch: 'one' }]
      if (path === '/api/students/messages/') return []
      if (path === '/api/branches/?is_active=true') return [{ code: 'one', name: 'Kulathoor' }]
      if (path === '/api/staff-attendance/') return { records: [], today: '2026-12-30' }
      throw new Error(path)
    }
    assert.equal(canAccessDashboard(role, new URLSearchParams('tab=messages&action=send'), 'POST'), true)
    const html = await renderDashboard(new URLSearchParams('tab=messages&template=fee&student=7'), api, 'staff')
    assert.match(html, /Fee payment pending/)
    assert.match(html, /name="students" value="7" checked/)
    assert.match(html, /Select all students/)
    assert.match(html, /Select all shown/)
    assert.match(html, /Kulathoor/)
    assert.match(html, /&lt;Learner&gt;/)
    assert.match(html, /Send notification/)
  }
})

test('recipient filters combine branch and search without including other branches', () => {
  assert.equal(matchesRecipient('kulathoor', 'Anu S7', 'kulathoor', 'anu'), true)
  assert.equal(matchesRecipient('vanchiyoor', 'Anu S7', 'kulathoor', 'anu'), false)
  assert.equal(matchesRecipient('vanchiyoor', 'Anu S7', '', 's7'), true)
  assert.equal(matchesRecipient('kulathoor', 'Anu S7', 'kulathoor', 'other'), false)
})

test('direct staff messages appear as escaped notifications with mark-as-read controls', () => {
  const html = renderStudentLessons({ name: 'Learner', phone: '', branch: 'School', course: 'Manual', emergency_contact_phone: '1234567890', messages: [{ id: 21, title: '<Fee reminder>', body: '<script>unsafe</script>', sender_name: 'Office', created_at: '2026-12-15T00:00:00Z' }] },
    { upcoming: [], history: [] }, { total: 0, completed: 0, remaining: 0, pending_fees: 0, payment_proofs: [] }, '', false,
    { today: '2026-12-15', history: [], attended: 0, late: 0, absent: 0, percentage: null }, [], { record: {}, documents: {}, statuses: [] }, '')
  assert.match(html, /&lt;Fee reminder&gt;/)
  assert.match(html, /&lt;script&gt;unsafe&lt;\/script&gt;/)
  assert.match(html, /name="action" value="message-read"/)
  assert.match(html, /name="message" value="21"/)
  assert.doesNotMatch(html, /You’re all caught up/)
})

test('staff send forwards one recipient and student read forwards only the message identifier', async () => {
  process.env.SMS_SESSION_SECRET = 'message-test-secret-with-at-least-32-characters'
  process.env.SMS_PUBLIC_ORIGIN = 'https://www.smsdrivingschools.com'
  const realFetch = globalThis.fetch
  const writes = []
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith('/api/auth/me/')) return Response.json({ role: 'instructor' })
    const body = JSON.parse(options.body)
    writes.push({ url: String(url), body, token: options.headers.Authorization })
    if (body.students) return Response.json({ sent_count: body.students.length }, { status: 201 })
    return new Response(null, { status: 204 })
  }
  const server = createServer((request, response) => handlePortal(request.url.startsWith('/student-login') ? '/student-login' : '/dashboard', request, response).catch(error => response.writeHead(500).end(error.message)))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  const headers = { Origin: process.env.SMS_PUBLIC_ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded', Cookie: `sms_staff=${sealSession({ apiToken: 'staff-message-token', username: 'staff', expiry: Date.now() + 60000 })}` }
  try {
    const sent = await realFetch(base + '/dashboard?tab=messages&action=send', { method: 'POST', headers, body: new URLSearchParams({ student: '7', title: 'Fee payment pending', body: 'Please contact the office.', sender: 'spoof' }), redirect: 'manual' })
    assert.equal(sent.status, 303)
    assert.equal(sent.headers.get('location'), '/dashboard?tab=messages&sent=1')
    assert.deepEqual(writes[0].body, { student: '7', title: 'Fee payment pending', body: 'Please contact the office.' })
    const read = await realFetch(base + '/student-login', { method: 'POST', headers: { ...headers, Cookie: 'sms_student=student-message-token' }, body: new URLSearchParams({ action: 'message-read', message: '21' }), redirect: 'manual' })
    assert.equal(read.status, 303)
    assert.equal(read.headers.get('location'), '/student-login#student-notifications')
    assert.deepEqual(writes[1].body, { message: '21' })
    assert.equal(writes[1].token, 'Token student-message-token')
    const bulk = await realFetch(base + '/dashboard?tab=messages&action=send', { method: 'POST', headers, body: new URLSearchParams([['students', '7'], ['students', '8'], ['title', 'Notice'], ['body', 'Check schedule']]), redirect: 'manual' })
    assert.equal(bulk.headers.get('location'), '/dashboard?tab=messages&sent=2')
    assert.deepEqual(writes[2].body, { students: ['7', '8'], title: 'Notice', body: 'Check schedule' })
  } finally {
    globalThis.fetch = realFetch
    await new Promise(resolve => server.close(resolve))
    delete process.env.SMS_SESSION_SECRET
    delete process.env.SMS_PUBLIC_ORIGIN
  }
})
