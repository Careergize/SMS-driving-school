import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { sealSession } from './staff-session.mjs'
import handler from './api/portal.mjs'

test('Maya saves a report and its rewritten PDF link works on a fresh server instance', async () => {
  process.env.SMS_SESSION_SECRET = 'assistant-download-test-secret-at-least-32-characters'
  process.env.SMS_PUBLIC_ORIGIN = 'https://www.smsdrivingschools.com'
  const realFetch = globalThis.fetch
  const id = 'abcdef0123456789abcdef0123456789'
  let snapshot, expired = false
  const requests = []
  globalThis.fetch = async (url, options) => {
    const path = new URL(url).pathname
    requests.push(path)
    assert.equal(options.headers.Authorization, 'Token test-staff-token')
    if (path === '/api/auth/me/') return Response.json({ role: 'manager' })
    if (path === '/api/branches/' || path === '/api/students/') return Response.json([])
    if (path === '/api/assistant/reports/') {
      snapshot = JSON.parse(options.body)
      return Response.json({ id }, { status: 201 })
    }
    if (path === `/api/assistant/reports/${id}/pdf/`) return expired
      ? new Response(null, { status: 404 })
      : new Response('%PDF-1.4\nreport', { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="sms-assistant-report.pdf"' } })
    throw new Error(path)
  }
  const coldPortal = await import('./staff-portal.mjs?pdf-cold-instance')
  const server = createServer((request, response) => {
    const action = request.url.startsWith('/cold/')
      ? coldPortal.handlePortal(request.url.slice('/cold'.length), request, response)
      : handler(request, response)
    action.catch(error => response.writeHead(500).end(error.message))
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  const headers = { Origin: process.env.SMS_PUBLIC_ORIGIN, Cookie: `sms_staff=${sealSession({ apiToken: 'test-staff-token', username: 'manager', expiry: Date.now() + 60000 })}` }
  try {
    const answer = await realFetch(base + '/api/portal?__sms_route=dashboard&assistant=ask', {
      method: 'POST', headers: { ...headers, 'X-Assistant-Panel': '1' }, body: new URLSearchParams({ question: 'Who has pending fees?' }),
    })
    assert.equal(answer.status, 200)
    assert.match(await answer.text(), new RegExp(`href="/assistant-reports/${id}"`))
    assert.equal(snapshot.question, 'Who has pending fees?')
    assert.equal(snapshot.title, 'Students with pending fees')
    for (const path of [`/cold/assistant-reports/${id}`, `/api/portal?__sms_route=assistant-reports/${id}`, `/cold/assistant-reports/${id}/`]) {
      const pdf = await realFetch(base + path, { headers })
      assert.equal(pdf.status, 200)
      assert.equal(pdf.headers.get('content-type'), 'application/pdf')
      assert.equal(pdf.headers.get('cache-control'), 'no-store')
      assert.ok((await pdf.text()).startsWith('%PDF-'))
    }
    assert.ok(!requests.includes('/api/assistant/pdf/'), 'downloads must use durable storage, not instance memory')
    expired = true
    const unavailable = await realFetch(base + `/cold/assistant-reports/${id}/`, { headers })
    assert.equal(unavailable.status, 410)
    assert.match(await unavailable.text(), /Ask Maya the question again/)
    const unauthenticated = await realFetch(base + `/cold/assistant-reports/${id}/`, { redirect: 'manual' })
    assert.equal(unauthenticated.status, 303)
    assert.equal(unauthenticated.headers.get('location'), '/login')
  } finally {
    globalThis.fetch = realFetch
    await new Promise(resolve => server.close(resolve))
    delete process.env.SMS_SESSION_SECRET
    delete process.env.SMS_PUBLIC_ORIGIN
  }
})
