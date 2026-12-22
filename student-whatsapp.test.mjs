import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { sealSession } from './staff-session.mjs'
import { handlePortal } from './staff-portal.mjs'

test('WhatsApp code delivery stays on the issued-code page and offers a user-initiated draft link', async () => {
  process.env.SMS_SESSION_SECRET = 'student-whatsapp-test-secret-at-least-32-characters'
  process.env.SMS_PUBLIC_ORIGIN = 'https://www.smsdrivingschools.com'
  const realFetch = globalThis.fetch
  const code = 'AbCdEfGhIjKlMnOpQrStUv12'
  let phone = '9876543210'
  let issues = 0
  const payloads = []
  globalThis.fetch = async (url, options) => {
    if (new URL(url).pathname === '/api/auth/me/') return Response.json({ role: 'manager' })
    assert.equal(new URL(url).pathname, '/api/students/7/access/')
    assert.equal(options.method, 'POST')
    assert.equal(options.headers.Authorization, 'Token test-staff-token')
    payloads.push(JSON.parse(options.body))
    issues++
    return Response.json({ id: 7, access_code: code, phone, name: '<Learner>' })
  }
  const server = createServer((request, response) => handlePortal('/dashboard', request, response).catch(error => response.writeHead(500).end(error.message)))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${server.address().port}/dashboard?tab=student-keys&issue-access=7`
  const headers = { Origin: process.env.SMS_PUBLIC_ORIGIN, Cookie: `sms_staff=${sealSession({ apiToken: 'test-staff-token', username: 'manager', expiry: Date.now() + 60000 })}` }
  const send = values => realFetch(url, { method: 'POST', headers, redirect: 'manual', body: new URLSearchParams(values) })
  try {
    for (const value of ['9876543210', '+91 98765 43210', '919876543210', '09876543210', '0091 9876543210']) {
      phone = value
      const response = await send({ delivery: 'whatsapp', birth_date: '1994-07-26' })
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('location'), null, 'cross-origin form redirects can be blocked by form-action CSP')
      assert.equal(response.headers.get('cache-control'), 'no-store')
      assert.equal(response.headers.get('referrer-policy'), 'no-referrer')
      assert.match(response.headers.get('content-security-policy'), /form-action 'self'/)
      const html = await response.text()
      assert.match(html, /&lt;Learner&gt;/)
      assert.match(html, /<code>AbCdEfGhIjKlMnOpQrStUv12<\/code>/)
      const href = html.match(/href="(https:\/\/wa\.me\/[^\"]+)"/)[1]
      const whatsapp = new URL(href.replaceAll('&amp;', '&'))
      assert.equal(whatsapp.pathname, '/919876543210')
      const message = whatsapp.searchParams.get('text')
      assert.ok(message.includes(code))
      assert.ok(message.includes('https://www.smsdrivingschools.com/student-login'))
      assert.match(html, /target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"/)
      assert.match(html, /check the recipient and tap Send/)
    }
    assert.equal(issues, 5)
    assert.deepEqual(payloads[0], { birth_date: '1994-07-26' })
    phone = 'missing-number'
    const invalid = await send({ delivery: 'whatsapp' })
    const invalidHtml = await invalid.text()
    assert.equal(invalid.status, 200)
    assert.match(invalidHtml, /valid WhatsApp number is not saved/)
    assert.ok(invalidHtml.includes(code), 'keep a private fallback when a number is invalid')
    assert.doesNotMatch(invalidHtml, /href="https:\/\/wa\.me/)
    phone = '+44 7700 900123'
    const show = await send({ delivery: 'show' })
    assert.match(await show.text(), /wa\.me\/447700900123/)
    assert.equal(issues, 7)
  } finally {
    globalThis.fetch = realFetch
    await new Promise(resolve => server.close(resolve))
    delete process.env.SMS_SESSION_SECRET
    delete process.env.SMS_PUBLIC_ORIGIN
  }
})
