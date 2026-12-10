import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { sealSession, openSession } from './staff-session.mjs'
import handler from './api/portal.mjs'

test('encrypted staff sessions survive instances and reject tampering, expiry and other keys', () => {
  process.env.SMS_SESSION_SECRET = 'test-secret-with-at-least-32-characters'
  const session = { apiToken: 'private-api-token', username: 'staff', expiry: Date.now() + 60_000 }
  const token = sealSession(session)
  assert.ok(!token.includes(session.apiToken))
  assert.deepEqual(openSession(token), session)
  assert.equal(openSession(token, session.expiry), undefined)
  const bytes = Buffer.from(token, 'base64url')
  bytes[30] ^= 1
  assert.equal(openSession(bytes.toString('base64url')), undefined)
  process.env.SMS_SESSION_SECRET = 'a-different-test-secret-of-32-characters'
  assert.equal(openSession(token), undefined)
})

test('deployed route renders login, submits credentials and signs out on a fresh instance', async () => {
  process.env.SMS_SESSION_SECRET = 'test-secret-with-at-least-32-characters'
  process.env.SMS_PUBLIC_ORIGIN = 'https://www.smsdrivingschools.com'
  const realFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options })
    return new Response(JSON.stringify(String(url).endsWith('/login/')
      ? { token: 'backend-token', username: 'staff' } : {}), { status: 200 })
  }
  const coldPortal = await import('./staff-portal.mjs?fresh-instance-test')
  const server = createServer((request, response) => {
    const action = request.url.startsWith('/logout')
      ? coldPortal.handlePortal('/logout', request, response) : handler(request, response)
    action.catch(error => { response.writeHead(500).end(error.message) })
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    const page = await realFetch(base + '/api/portal?__sms_route=login')
    assert.equal(page.status, 200)
    assert.match(await page.text(), /Staff sign in/)
    const forbidden = await realFetch(base + '/api/portal?__sms_route=login', {
      method: 'POST', headers: { Origin: 'https://other.example' }, body: 'username=staff&password=test',
    })
    assert.equal(forbidden.status, 403)
    assert.equal(calls.length, 0)
    const login = await realFetch(base + '/api/portal?__sms_route=login', {
      method: 'POST', redirect: 'manual',
      headers: { Origin: process.env.SMS_PUBLIC_ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'username=staff&password=test',
    })
    assert.equal(login.status, 303)
    assert.equal(login.headers.get('location'), '/dashboard')
    const cookie = login.headers.get('set-cookie')
    assert.match(cookie, /HttpOnly/)
    assert.match(cookie, /Secure/)
    assert.deepEqual(JSON.parse(calls[0].options.body), { username: 'staff', password: 'test' })
    const logout = await realFetch(base + '/logout', {
      method: 'POST', redirect: 'manual', headers: { Cookie: cookie.split(';')[0], Origin: process.env.SMS_PUBLIC_ORIGIN },
    })
    assert.equal(logout.status, 303)
    assert.equal(calls[1].options.headers.Authorization, 'Token backend-token')
    assert.ok(calls[1].url.endsWith('/api/auth/logout/'))
    assert.match(logout.headers.get('set-cookie'), /Max-Age=0/)
    delete process.env.SMS_SESSION_SECRET
    const previousVercel = process.env.VERCEL
    const previousError = console.error
    const logs = []
    process.env.VERCEL = '1'
    console.error = (...args) => logs.push(args)
    try {
      const unconfigured = await realFetch(base + '/api/portal?__sms_route=login', {
        method: 'POST', headers: { Origin: process.env.SMS_PUBLIC_ORIGIN },
        body: 'username=staff&password=private-test-password',
      })
      assert.equal(unconfigured.status, 503)
      assert.match(await unconfigured.text(), /configure the session secret and redeploy/)
      assert.equal(calls.length, 2, 'configuration failure must not attempt Django authentication')
      assert.equal(logs[0][1].code, 'SMS_SESSION_CONFIGURATION')
      assert.ok(!JSON.stringify(logs).includes('private-test-password'))
    } finally {
      console.error = previousError
      if (previousVercel === undefined) delete process.env.VERCEL
      else process.env.VERCEL = previousVercel
    }
  } finally {
    globalThis.fetch = realFetch
    await new Promise(resolve => server.close(resolve))
    delete process.env.SMS_SESSION_SECRET
    delete process.env.SMS_PUBLIC_ORIGIN
  }
})
