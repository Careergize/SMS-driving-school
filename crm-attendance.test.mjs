import test from 'node:test'
import assert from 'node:assert/strict'
import { renderAttendance } from './crm-attendance.mjs'

test('attendance renders independent course plans and progress', async () => {
  const part = (course, label, planned, completed) => ({ course, label, planned, completed, remaining: planned - completed, upcoming: 0, absent: 0, awaiting_mark: 0, progress: completed * 100 / planned })
  const html = await renderAttendance(new URLSearchParams('date=2026-12-20'), async () => ({ today: '2026-12-20', days: ['2026-12-20'], rows: [{ id: 1, code: 'S1', name: 'Learner', branch: 1, marks: {}, training: { planned: 30, completed: 3, courses: [part('manual', 'Manual car', 20, 2), part('two-wheeler-gear', 'Two-wheeler with gear', 10, 1)], unassigned: { completed: 0, upcoming: 0, absent: 0, awaiting_mark: 0 } } }] }), [{ id: 1, label: 'School' }])
  assert.match(html, /name="course_plan:manual"[^>]*value="20"/)
  assert.match(html, /name="course_plan:two-wheeler-gear"[^>]*value="10"/)
  assert.match(html, /<dt>Remaining<\/dt><dd>18<\/dd>/)
  assert.match(html, /<dt>Remaining<\/dt><dd>9<\/dd>/)
})
