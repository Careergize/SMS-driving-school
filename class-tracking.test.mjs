import test from 'node:test'
import assert from 'node:assert/strict'
import { trainingPlanFields, classHistoryCsv } from './crm-attendance.mjs'

test('car plans submit Road and H class counts per course', () => {
  const fields = new URLSearchParams({ 'course_plan:manual': '25', 'class_road:manual': '20',
    'class_h:manual': '5', 'course_plan:two-wheeler-gear': '10' })
  assert.deepEqual(trainingPlanFields(fields), { course_plans: { manual: '25', 'two-wheeler-gear': '10' },
    class_type_plans: { manual: { road: 20, h: 5 } } })
})

test('CSV labels class types and escapes spreadsheet formulas', () => {
  const csv = classHistoryCsv({ name: '=1+1', code: 'S1', entries: [
    { date: '2026-12-30', course: 'Manual car', class_type: 'h', instructor: 'A "B"', attendance: 'present', approved: true }
  ] })
  assert.match(csv, /H class/)
  assert.match(csv, /"'=1\+1"/)
  assert.match(csv, /A ""B""/)
})
