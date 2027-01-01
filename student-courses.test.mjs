import test from 'node:test'

test('Practice offers separate manual and automatic selections and preserves legacy records', () => {
  const choices = renderCourseChoices(['practice-auto', 'refresher'])
  assert.match(choices, /<h4>Practice<\/h4>/)
  assert.match(choices, /value="practice-manual"/)
  assert.match(choices, /value="practice-auto" checked/)
  assert.match(choices, /value="refresher" checked/)
  assert.doesNotMatch(renderCourseChoices(), /value="refresher"/)
})
import assert from 'node:assert/strict'
import { readStudentFields, renderCourseChoices, renderStudentDialog, studentCourseNames } from './crm-students.mjs'
import { renderDashboard } from './crm-dashboard.mjs'
import { createServer } from 'node:http'
import { sealSession } from './staff-session.mjs'
import { handlePortal } from './staff-portal.mjs'

const student = { id: 7, name: 'Learner', code: 'L7', branch: 'one', course: 'manual', courses: ['manual', 'two-wheeler'], status: 'enrolled', enrolled_on: '2026-12-12', lessons: [] }
const api = async path => {
  if (path === '/api/auth/me/') return { role: 'manager' }
  if (path.startsWith('/api/students/7/')) return student
  if (path.startsWith('/api/students/')) return [student]
  if (path.startsWith('/api/branches/')) return [{ code: 'one', name: 'School', area: '' }]
  if (path.startsWith('/api/instructors/')) return []
  if (path === '/api/enquiries/') return []
  throw new Error(path)
}

test('course selection supports simultaneous car and two-wheeler choices and submits all values', () => {
  const html = renderCourseChoices(student.courses)
  assert.match(html, /name="courses" value="manual" checked/)
  assert.match(html, /name="courses" value="two-wheeler" checked/)
  const fields = new URLSearchParams('courses_present=true&courses=manual&courses=two-wheeler&name=Learner')
  assert.deepEqual(readStudentFields(fields).courses, ['manual', 'two-wheeler'])
  assert.deepEqual(readStudentFields(new URLSearchParams('courses_present=true')).courses, [])
  assert.equal(studentCourseNames(student), 'Manual car, Two-wheeler')
})

test('student edits preselect every course and profile cards display all assigned courses', async () => {
  const dialog = await renderStudentDialog(new URLSearchParams('tab=students&student=7&action=edit'), api, [{ id: 'one', label: 'School' }])
  assert.match(dialog, /name="courses" value="manual" checked/)
  assert.match(dialog, /name="courses" value="two-wheeler" checked/)
  const directory = await renderDashboard(new URLSearchParams('tab=students'), api, 'manager')
  assert.match(directory, /Manual car, Two-wheeler/)
})

test('new student form requires birth date and offers separate geared and gearless two-wheeler checkboxes', async () => {
  const dialog = await renderStudentDialog(new URLSearchParams('tab=students&action=add'), api, [{ id: 'one', label: 'School' }])
  assert.match(dialog, /name="birth_date"[^>]*type="text"[^>]*placeholder="DD\/MM\/YYYY"[^>]* required/)
  assert.match(dialog, /name="enrolled_on"[^>]*placeholder="DD\/MM\/YYYY"/)
  assert.match(dialog, /name="courses" value="two-wheeler-gear"/)
  assert.match(dialog, /name="courses" value="two-wheeler-auto"/)
  assert.doesNotMatch(dialog, /name="courses" value="two-wheeler"/)
  assert.match(dialog, /Two-wheeler with gear/)
  assert.match(dialog, /Two-wheeler without gear/)
  const fields = new URLSearchParams('birth_date=1994-07-26&courses_present=true&courses=manual&courses=two-wheeler-gear&courses=two-wheeler-auto')
  assert.deepEqual(readStudentFields(fields).courses, ['manual', 'two-wheeler-gear', 'two-wheeler-auto'])
  assert.equal(readStudentFields(fields).birth_date, '1994-07-26')
  assert.equal(readStudentFields(new URLSearchParams('birth_date=26%2F07%2F1994&enrolled_on=05%2F01%2F2026')).birth_date, '1994-07-26')
})

test('student edits and registration approval forward all selected course assignments', async () => {
  process.env.SMS_SESSION_SECRET = 'multi-course-test-secret-of-at-least-32-characters'
  process.env.SMS_PUBLIC_ORIGIN = 'https://www.smsdrivingschools.com'
  const realFetch = globalThis.fetch
  const writes = []
  globalThis.fetch = async (url, options) => {
    if (new URL(url).pathname === '/api/auth/me/') return Response.json({ role: 'manager' })
    writes.push({ path: new URL(url).pathname, body: JSON.parse(options.body) })
    return Response.json({ id: 7 })
  }
  const server = createServer((request, response) => handlePortal('/dashboard', request, response).catch(error => response.writeHead(500).end(error.message)))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  const headers = { Origin: process.env.SMS_PUBLIC_ORIGIN, Cookie: `sms_staff=${sealSession({ apiToken: 'test-token', username: 'manager', expiry: Date.now() + 60000 })}` }
  try {
    for (const query of ['tab=students&student=7&action=edit', 'tab=enquiries&approve=7']) {
      const response = await realFetch(base + '/dashboard?' + query, { method: 'POST', redirect: 'manual', headers,
        body: new URLSearchParams('name=Learner&branch=one&courses_present=true&courses=manual&courses=two-wheeler') })
      assert.equal(response.status, 303)
    }
    assert.equal(writes[0].path, '/api/students/7/')
    assert.equal(writes[1].path, '/api/enquiries/7/approve/')
    for (const write of writes) assert.deepEqual(write.body.courses, ['manual', 'two-wheeler'])
  } finally {
    globalThis.fetch = realFetch
    await new Promise(resolve => server.close(resolve))
    delete process.env.SMS_SESSION_SECRET
    delete process.env.SMS_PUBLIC_ORIGIN
  }
})
