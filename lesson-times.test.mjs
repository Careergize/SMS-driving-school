import test from 'node:test'
import assert from 'node:assert/strict'
import { lessonTimeFields, lessonClock } from './lesson-times.mjs'

test('lesson start and end times preserve minutes and reject invalid intervals', () => {
  assert.deepEqual(lessonTimeFields('2026-12-30', '09:15', '10:45'), { starts_at: '2026-12-30T09:15:00+05:30', duration_minutes: 90 })
  assert.equal(lessonTimeFields('2026-12-30', '23:00', '00:00').duration_minutes, 60)
  assert.throws(() => lessonTimeFields('2026-12-30', '10:00', '09:00'))
  assert.throws(() => lessonTimeFields('2026-12-30', '10:00', '10:00'))
  assert.equal(lessonClock(645), '10:45')
})
