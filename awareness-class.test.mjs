import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { renderLicenceJourney, renderStudentLicence } from './crm-licences.mjs'
import { handlePortal } from './staff-portal.mjs'

test('awareness follows the learner test and only students see completion controls', () => {
  const record = { ll_result: 'passed', practice_status: 'not-started' }
  const staff = renderLicenceJourney(record)
  assert.ok(staff.indexOf('Learner’s licence test') < staff.indexOf('Awareness class'))
  assert.ok(staff.indexOf('Awareness class') < staff.indexOf('Driving practice'))
  assert.equal((staff.match(/<li(?:\s[^>]*)?>/g) || []).length, 7)
  assert.match(staff, /Awareness class[\s\S]*?Pending/)
  assert.doesNotMatch(staff, /awareness-complete/)
  const student = renderStudentLicence({ record, documents: {} })
  assert.match(student, /value="awareness-status"/)
  assert.match(student, /value="false" selected>Pending/)
  assert.match(student, /value="true">Completed/)
  const completed = renderStudentLicence({ record: { ...record, awareness_completed_on: '2026-12-20' }, documents: {} })
  assert.match(completed, /Marked completed by student/)
  assert.match(completed, /value="true" selected>Completed/)
  assert.match(completed, /Save awareness status/)
})

test('student portal forwards completion without accepting a different student identifier', async () => {
  process.env.SMS_PUBLIC_ORIGIN = 'https://www.smsdrivingschools.com'
  const realFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options })
    return new Response(null, { status: 204 })
  }
  const server = createServer((request, response) => handlePortal('/student-login', request, response).catch(error => response.writeHead(500).end(error.message)))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    const headers = { Origin: process.env.SMS_PUBLIC_ORIGIN, Cookie: 'sms_student=student-session', 'Content-Type': 'application/x-www-form-urlencoded' }
    const response = await realFetch(base + '/student-login', { method: 'POST', headers, redirect: 'manual', body: new URLSearchParams({ action: 'awareness-status', completed: 'false', student: '99' }) })
    assert.equal(response.status, 303)
    assert.equal(response.headers.get('location'), '/student-login?awareness=saved#student-licence')
    assert.ok(calls[0].url.endsWith('/api/auth/student-portal/?action=awareness-status'))
    assert.equal(calls[0].options.headers.Authorization, 'Token student-session')
    assert.deepEqual(JSON.parse(calls[0].options.body), { completed: false })
    const unauthorized = await realFetch(base + '/student-login', { method: 'POST', headers: { Origin: headers.Origin }, redirect: 'manual', body: 'action=awareness-complete&completed=true' })
    assert.equal(unauthorized.headers.get('location'), '/student-login')
    assert.equal(calls.length, 1)
    const crossOrigin = await realFetch(base + '/student-login', { method: 'POST', headers: { ...headers, Origin: 'https://other.example' }, redirect: 'manual', body: 'action=awareness-complete&completed=true' })
    assert.equal(crossOrigin.status, 403)
    assert.equal(calls.length, 1)
  } finally {
    globalThis.fetch = realFetch
    await new Promise(resolve => server.close(resolve))
    delete process.env.SMS_PUBLIC_ORIGIN
  }
})
