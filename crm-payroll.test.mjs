import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestedPeriod, defaultPaymentPeriod } from './public/payroll-ui.js'
import { renderPayroll } from './crm-payroll.mjs'

test('suggests editable coverage dates for each pay frequency', () => {
  assert.deepEqual(defaultPaymentPeriod('2026-12-27'), ['2026-12-01', '2026-12-31'])
  assert.deepEqual(defaultPaymentPeriod('2028-02-10'), ['2028-02-01', '2028-02-29'])
  assert.deepEqual(suggestedPeriod('daily', '2026-12-27'), ['2026-12-27', '2026-12-27'])
  assert.deepEqual(suggestedPeriod('weekly', '2027-01-03'), ['2026-12-28', '2027-01-03'])
  assert.deepEqual(suggestedPeriod('monthly', '2028-02-10'), ['2028-02-01', '2028-02-29'])
  assert.equal(suggestedPeriod('custom', '2026-12-27'), null)
  assert.equal(suggestedPeriod('daily', '2026-02-31'), null)
})

test('payroll explains payment dates and preserves form field names', async () => {
  const html = await renderPayroll(new URLSearchParams(), async () => ({
    profiles: [{ id: 1, name: 'Test <staff>', role: 'Instructor', branch: 'A', active: true, frequency: 'weekly', monthly_salary: 12000 }],
    payments: [], available: { instructors: [], reception: [] }
  }), [{ id: 'A', label: 'Branch A' }], null)
  for (const field of ['profile', 'amount', 'paid_on', 'period_start', 'period_end']) assert.ok(html.includes('name="' + field + '"'))
  assert.ok(html.includes('Dates covered by this payment'))
  assert.ok(html.includes('Test &lt;staff&gt;'))
})
