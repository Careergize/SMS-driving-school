import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { renderPayments } from './crm-payments.mjs'
import { handlePortal } from './staff-portal.mjs'
import { sealSession } from './staff-session.mjs'

const student = { id: 7, name: 'Learner', code: 'L7', branch: 'one', total_fee: '10000', amount_paid: '1000', payment_proofs: [{ id: 12, amount: '1000', reference: '[Office payment] RCPT-1' }] }

test('Manage payment offers distinct fee-total and receipt editors with existing details', async () => {
  const html = await renderPayments(new URLSearchParams('tab=finance&student=7&action=edit'), async path => path === '/api/students/7/' ? student : [student], [{ id: 'one', label: 'School' }])
  assert.match(html, /Edit payment details/)
  assert.match(html, /Edit receipt details/)
  assert.match(html, /name="total_fee"[^>]+value="10000"/)
  assert.match(html, /name="amount_paid"[^>]+value="1000"/)
  assert.match(html, /name="amount"[^>]+value="1000"/)
  assert.match(html, /value="office" selected/)
  assert.match(html, /name="reference"[^>]+value="RCPT-1"/)
  assert.match(html, /View receipt \/ screenshot/)
  assert.match(html, /action=edit&amp;proof=12/)
})

test('Finance saves receipt corrections separately from fee totals and preserves branch filters', async () => {
  process.env.SMS_SESSION_SECRET = 'finance-payment-test-secret-at-least-32-characters'
  process.env.SMS_PUBLIC_ORIGIN = 'https://www.smsdrivingschools.com'
  const realFetch = globalThis.fetch
  const writes = []
  globalThis.fetch = async (url, options) => {
    const path = new URL(url).pathname
    if (path === '/api/auth/me/') return Response.json({ role: 'manager' })
    if (path === '/api/students/7/' && !options.body) return Response.json(student)
    if (path === '/api/students/' && !options.body) return Response.json([student])
    if (path === '/api/branches/') return Response.json([{ code: 'one', name: 'School', area: '' }])
    if (path === '/api/vehicles/fuel/') return Response.json({ entries: [] })
    if (path === '/api/vehicles/maintenance/') return Response.json([])
    writes.push({ path, body: JSON.parse(options.body) })
    return Response.json({})
  }
  const server = createServer((request, response) => handlePortal('/dashboard', request, response).catch(error => response.writeHead(500).end(error.message)))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}/dashboard?tab=finance&branch=one&student=7&action=edit`
  const headers = { Origin: process.env.SMS_PUBLIC_ORIGIN, Cookie: `sms_staff=${sealSession({ apiToken: 'manager-token', username: 'manager', expiry: Date.now() + 60000 })}` }
  try {
    const receipt = await realFetch(base + '&proof=12', { method: 'POST', headers, redirect: 'manual', body: new URLSearchParams({ amount: '1500', reference: 'UPI-NEW', payment_method: 'online', student: '999' }) })
    assert.equal(receipt.status, 303)
    assert.equal(receipt.headers.get('location'), '/dashboard?tab=finance&branch=one&student=7&action=edit&saved=receipt')
    assert.deepEqual(writes[0], { path: '/api/students/fee-proofs/12/', body: { amount: '1500', reference: 'UPI-NEW', payment_method: 'online' } })
    const totals = await realFetch(base, { method: 'POST', headers, redirect: 'manual', body: new URLSearchParams({ total_fee: '10000', amount_paid: '2500', course: 'two-wheeler' }) })
    assert.equal(totals.status, 303)
    assert.equal(totals.headers.get('location'), '/dashboard?tab=finance&branch=one&saved=payment')
    assert.deepEqual(writes[1], { path: '/api/students/7/', body: { total_fee: '10000', amount_paid: '2500' } })
    const wrongReceipt = await realFetch(base + '&proof=99', { method: 'POST', headers, redirect: 'manual', body: new URLSearchParams({ amount: '1500', reference: 'WRONG', payment_method: 'online' }) })
    assert.equal(wrongReceipt.status, 404)
    assert.match(await wrongReceipt.text(), /Receipt not found for this student/)
    assert.equal(writes.length, 2)
  } finally {
    globalThis.fetch = realFetch
    await new Promise(resolve => server.close(resolve))
    delete process.env.SMS_SESSION_SECRET
    delete process.env.SMS_PUBLIC_ORIGIN
  }
})
