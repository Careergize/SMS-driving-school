import test from 'node:test'
import assert from 'node:assert/strict'
import { drivingTestReminder, renderStudentLessons } from './crm-calendar.mjs'

const record = { dl_test_date: '2026-12-27', dl_result: 'pending' }

test('driving test reminder runs from three days before through test day', () => {
  assert.equal(drivingTestReminder(record, '2026-12-23'), null)
  for (const day of [24, 25, 26, 27]) {
    const notice = drivingTestReminder(record, '2026-12-' + day)
    assert.match(notice.message, /27 December 2026/)
    assert.match(notice.message, /Aadhaar card/)
  }
  assert.equal(drivingTestReminder(record, '2026-12-27').title, 'Driving test today')
  assert.equal(drivingTestReminder(record, '2026-12-28'), null)
  assert.equal(drivingTestReminder({ ...record, dl_result: 'passed' }, '2026-12-26'), null)
  assert.ok(drivingTestReminder({ dl_test_date: '2027-01-01', dl_result: 'pending' }, '2026-12-29'))
})

test('reminder appears in student notifications', () => {
  const html = renderStudentLessons(
    { name: 'Student', phone: '', branch: 'School', course: 'Manual' },
    { upcoming: [], history: [] },
    { total: 0, completed: 0, remaining: 0, pending_fees: 0, payment_proofs: [] },
    '', false, { today: '2026-12-24', history: [], attended: 0, late: 0, absent: 0, percentage: null },
    [], { record, documents: {}, statuses: [] }, ''
  )
  assert.match(html, /Driving test reminder/)
  assert.match(html, /don’t forget to bring your Aadhaar card/)
})
