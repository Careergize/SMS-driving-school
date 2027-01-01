import test from 'node:test'
import assert from 'node:assert/strict'
import { formatDate, formatDateTime, dateInputValue, parseDateInput } from './date-format.mjs'

test('dates display as day/month/year', () => {
  assert.equal(formatDate('2026-12-27'), '27/12/2026')
  assert.equal(formatDate('2026-01-05'), '05/01/2026')
  assert.equal(formatDate('2026-12-31T20:00:00Z'), '01/01/2027')
  assert.equal(formatDate(null), '—')
  assert.equal(formatDate('invalid'), '—')
  assert.match(formatDateTime('2026-12-31T20:00:00Z'), /^01\/01\/2027, /)
})

test('student date inputs round-trip to API dates and reject invalid days', () => {
  assert.equal(dateInputValue('2000-02-29'), '29/02/2000')
  assert.equal(parseDateInput('29/02/2000'), '2000-02-29')
  assert.equal(parseDateInput('29/02/2025'), null)
  assert.equal(parseDateInput('31/04/2026'), null)
})
