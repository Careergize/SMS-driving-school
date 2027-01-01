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

import { renderDashboard } from './crm-dashboard.mjs'
import { canAccessDashboard } from './staff-roles.mjs'
test('student directory excludes finance while payments has balances and proof management', async()=>{
 const student={id:1,code:'STU-1',name:'Sample student',branch:'one',course:'manual',status:'enrolled',total_fee:'10000',amount_paid:'5000',payment:'unpaid'}
 const api=async path=>{
  if(path==='/api/auth/me/') return {role:'manager'}
  if(path.startsWith('/api/branches/')) return [{code:'one',name:'School',area:''}]
  if(path.startsWith('/api/students/')) return [student]
  if(path==='/api/enquiries/') return []
  throw new Error(path)
 }
 const directory=await renderDashboard(new URLSearchParams('tab=students'),api,'admin')
 assert.doesNotMatch(directory,/Filter students by payment|<th scope="col">Payment<\/th>/)
 assert.doesNotMatch(directory,/Pending registrations/)
 assert.match(directory,/tab=enquiries/)
 const enquiries=await renderDashboard(new URLSearchParams('tab=enquiries'),api,'admin')
 assert.match(enquiries,/Pending registrations/)
 assert.match(directory,/student-directory-card/)
 assert.match(directory,/tab=messages&amp;student=1/)
 const filtered=await renderDashboard(new URLSearchParams('tab=students&student-status=completed'),api,'admin')
 assert.match(filtered,/No matching students/)
 assert.doesNotMatch(filtered,/student-directory-card/)
 const payments=await renderDashboard(new URLSearchParams('tab=payments&payment=partial'),api,'admin')
 assert.match(payments,/Balance pending/)
 assert.match(payments,/Manage payment/)
 assert.match(payments,/5,000/)
 assert.equal(canAccessDashboard('reception',new URLSearchParams('tab=payments')),false)
 assert.equal(canAccessDashboard('instructor',new URLSearchParams('tab=payments')),false)
})
