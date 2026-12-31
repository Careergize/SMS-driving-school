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
    summaries: [{ profile: 1, name: 'Test <staff>', salary: '12000', salary_paid: '4000', balance: '8000', incentives_paid: '500', total_paid: '4500' }],
    payments: [{ name: 'Test <staff>', kind: 'incentive', amount: '500', balance_after: '8000' }], available: { instructors: [], reception: [] }
  }), [{ id: 'A', label: 'Branch A' }], null)
  for (const field of ['profile', 'kind', 'amount', 'paid_on', 'period_start', 'period_end', 'month']) assert.ok(html.includes('name="' + field + '"'))
  assert.ok(html.includes('Dates covered by this payment'))
  assert.ok(html.includes('Test &lt;staff&gt;'))
  for (const label of ['Monthly balance', 'Incentives paid', 'Salary balance after payment', 'value="incentive"']) assert.ok(html.includes(label))
})

test('staff filter limits balances, settings and history to the selected person', async () => {
  const profiles = [
    { id: 1, name: 'Anil', role: 'Instructor', branch: 'A', active: true, frequency: 'monthly', monthly_salary: 10000 },
    { id: 2, name: 'Bina', role: 'Reception', branch: 'A', active: true, frequency: 'monthly', monthly_salary: 12000 }
  ]
  const data = {
    profiles, summaries: profiles.map(p => ({ profile: p.id, name: p.name, salary: p.monthly_salary })),
    payments: profiles.map(p => ({ profile: p.id, name: p.name, reference: p.name + '-receipt' })),
    available: { instructors: [], reception: [] }
  }
  const html = await renderPayroll(new URLSearchParams('staff=1&month=2026-12'), async () => data, [], null)
  assert.match(html, /name="staff"/)
  assert.match(html, /value="1" selected/)
  assert.match(html, /Anil-receipt/)
  assert.doesNotMatch(html, /Bina-receipt/)
  assert.match(html, /name="staff_filter" value="1"/)
})

test('instructor payroll offers a dated daily paid action', async () => {
  const html = await renderPayroll(new URLSearchParams('month=2026-12'), async () => ({
    profiles: [{ id: 3, instructor: 4, name: 'Vivek', role: 'Instructor', branch: 'A', active: true, daily_rate: '800' }],
    summaries: [{ profile: 3, name: 'Vivek', role: 'Instructor', daily_rate: '800', paid_days: 1, paid_dates: ['2026-12-25'], balance: null }],
    payments: [], available: { instructors: [], reception: [] }
  }), [], null)
  for (const text of ['Mark instructor salary paid', 'name="daily_date"', '25 Dec 2026', 'name="daily_rate"', 'value="incentive"']) assert.ok(html.includes(text))
})
