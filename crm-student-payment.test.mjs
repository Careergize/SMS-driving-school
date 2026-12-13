import test from 'node:test'
import assert from 'node:assert/strict'
import {studentPaymentStatus,studentPaymentLabel} from './crm-students.mjs'
test('recorded partial payments show balance pending until fully paid',()=>{
  const student={total_fee:'10000.00',amount_paid:'5000.00',payment:'unpaid'}
  assert.equal(studentPaymentStatus(student),'partial')
  assert.equal(studentPaymentLabel(student),'Balance pending')
  assert.equal(studentPaymentStatus({...student,amount_paid:0}),'unpaid')
  assert.equal(studentPaymentStatus({...student,amount_paid:10000}),'paid')
  assert.equal(studentPaymentStatus({payment:'unpaid',total_fee:null,amount_paid:null}),'unpaid')
})
