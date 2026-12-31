import test from 'node:test'
import assert from 'node:assert/strict'
import { renderStudentFees } from './crm-student-fees.mjs'

test('Peroorkada uses its own QR and UPI', () => {
  const html = renderStudentFees({ pending_fees: 1000 }, 'Peroorkada')
  assert.match(html, /student-fee-qr-peroorkada.jpeg/)
  assert.match(html, /smsperoorkadabranch.86@oksbi/)
  assert.doesNotMatch(html, /sumisms87-2@okicici|varun.124150-2@okicici/)
})
test('shared branches retain their payment QR', () => {
  for (const branch of ['Kulathoor', 'Manacaud']) {
    assert.match(renderStudentFees({ pending_fees: 1000 }, branch), /student-fee-qr-kulathoor.jpeg/)
  }
})
