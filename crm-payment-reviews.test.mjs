import test from 'node:test'
import assert from 'node:assert/strict'
import { paymentHistory, renderPaymentReviews } from './crm-payment-reviews.mjs'

const payments = [
  { id: 1, student: 'Anu <Test>', student_code: 'STU-1', branch: 'Kulathoor', amount: '500', status: 'approved', reviewed_at: '2026-12-30T12:00:00Z' },
  { id: 2, student: 'Binu', student_code: 'STU-2', branch: 'Kulathoor', amount: '200', status: 'pending' },
  { id: 3, student: 'Anu <Test>', student_code: 'STU-1', branch: 'Kulathoor', amount: '100', status: 'rejected' }
]
test('history shows only approved payments and filters by student', () => {
  const html = paymentHistory(payments, 'stu-1')
  assert.match(html, /Anu &lt;Test&gt;/)
  assert.match(html, /fee-proofs\/1/)
  assert.doesNotMatch(html, /Binu|fee-proofs\/3/)
  assert.match(paymentHistory(payments, 'Binu'), /No approved payments/)
})
test('history is below submissions and retains branch filter', async () => {
  const api = async path => { assert.match(path, /branch=kulathoor/); return { payments } }
  const html = await renderPaymentReviews(new URLSearchParams({branch:'kulathoor','history-search':'Anu'}), api)
  assert.ok(html.indexOf('Payment submissions') < html.indexOf('Student payment history'))
  assert.match(html, /name="branch" value="kulathoor"/)
})
