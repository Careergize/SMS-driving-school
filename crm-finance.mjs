import { formatDate } from './date-format.mjs'
import { escapeHtml } from './backend-api.mjs'
import { renderPayments } from './crm-payments.mjs'

const money = value => value == null ? 'Not recorded' : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value)
const cents = value => Math.round(Number(value ?? 0) * 100)
const sum = (rows, field) => rows.reduce((total, row) => total + cents(row[field]), 0) / 100

export async function renderFinance(filters, api, branches, selected, issue) {
  const params = new URLSearchParams({ branch_active: 'true', ...(selected ? { branch: selected.id } : {}) })
  const [students, fuelData, maintenance, payroll] = await Promise.all([
    api('/api/students/?' + params),
    api('/api/vehicles/fuel/?' + params),
    api('/api/vehicles/maintenance/?' + params),
    api('/api/payroll/' + (selected ? '?branch=' + encodeURIComponent(selected.id) : '')),
  ])
  const fuel = fuelData.entries
  // Share the same student snapshot with payment filtering and editing.
  const payments = await renderPayments(filters, path => path.startsWith('/api/students/?') ? Promise.resolve(students) : api(path), branches, selected, issue)
  const balance = students.reduce((total, student) => total + (student.total_fee == null || student.amount_paid == null ? 0 : Math.max(0, cents(student.total_fee) - cents(student.amount_paid))), 0) / 100
  const incomplete = students.filter(student => student.total_fee == null || student.amount_paid == null).length
  const fuelTotal = sum(fuel, 'total_expense')
  const serviceTotal = sum(maintenance, 'cost')
  const vehicleLink = (section, action, id) => escapeHtml('/dashboard?' + new URLSearchParams({ tab: 'vehicles', section, ...(selected ? { branch: selected.id } : {}), ...(action ? { action } : {}), ...(id ? { record: id } : {}) }))
  const cards = [
    ['Recorded course fees', sum(students, 'total_fee')],
    ['Recorded collections', sum(students, 'amount_paid')],
    ['Outstanding balance', balance],
    ['Fuel costs', fuelTotal],
    ['Maintenance costs', serviceTotal],
    ['Total vehicle costs', fuelTotal + serviceTotal],
    ['Payroll paid', sum(payroll.payments, 'amount')],
  ]
  const expenses = [
    ...fuel.map(record => ({ date: record.filled_on, vehicle: record.registration, category: 'Fuel', detail: `${record.litres} litres · ${record.branch_name}`, amount: record.total_expense, section: 'fuel', id: record.id })),
    ...maintenance.map(record => ({ date: record.completed_on || record.scheduled_on, vehicle: record.registration, category: record.completed_on ? 'Maintenance · completed' : 'Maintenance · scheduled', detail: record.service_provider || record.kind, amount: record.cost, section: 'maintenance', id: record.id })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date)))
  return `<section class="crm-intro"><h1>Finance</h1><p>Student fees, collections, payment proofs, fuel, and maintenance in one place.</p></section>
    <nav class="enquiry-tabs" aria-label="Finance sections"><a href="#finance-summary">Summary</a><a href="#finance-payments">Student payments</a><a href="#finance-expenses">Vehicle expenses</a><a href="#finance-payroll">Payroll expenses</a></nav>
    <section id="finance-summary"><h2>Financial summary · ${selected ? selected.label : 'All active branches'}</h2><p>All recorded dates. Summary follows the branch filter; student search and payment status filter the payment table only. Collections are cumulative verified amounts entered on student records.</p>
    <div class="crm-summary-cards">${cards.map(([label, value]) => `<div class="crm-card crm-kpi"><div>${label}</div><strong>${money(value)}</strong></div>`).join('')}</div>
    ${incomplete ? `<p>${incomplete} student record(s) have incomplete fee details; their balances are excluded.</p>` : ''}
    <p>Maintenance totals include scheduled and completed records with a cost. ${maintenance.filter(record => record.cost == null).length} maintenance record(s) have no cost entered. Submitted payment proofs are available under Manage payment and require verification before updating collections.</p></section>
    <section id="finance-payments">${payments}</section>
    <section id="finance-payroll"><div class="crm-section-title"><h2>Payroll expenses</h2><a class="student-action" href="/dashboard?tab=payroll">Manage payroll</a></div><div class="crm-card crm-table"><table><thead><tr><th>Paid on</th><th>Staff</th><th>Branch</th><th>Type</th><th>Amount</th></tr></thead><tbody>${payroll.payments.map(p => `<tr><td>${formatDate(p.paid_on)}</td><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.branch)}</td><td>${p.kind === 'incentive' ? 'Incentive' : 'Salary'}</td><td>${money(p.amount)}</td></tr>`).join('') || '<tr><td colspan="5">No payroll payments recorded.</td></tr>'}</tbody></table></div></section>
    <section id="finance-expenses"><div class="crm-section-title"><h2>Vehicle expenses</h2><a class="student-action" href="${vehicleLink('fuel', 'add')}">Add fuel expense</a><a class="student-action" href="${vehicleLink('maintenance', 'add')}">Add maintenance / bill</a></div>
    <div class="crm-card crm-table" tabindex="0"><table aria-label="Finance vehicle expenses"><thead><tr><th>Date</th><th>Vehicle</th><th>Category</th><th>Details</th><th>Cost</th><th>Actions</th></tr></thead><tbody>${expenses.map(record => `<tr><td>${record.date ? formatDate(record.date) : 'Not recorded'}</td><td>${escapeHtml(record.vehicle)}</td><td>${escapeHtml(record.category)}</td><td>${escapeHtml(record.detail)}</td><td>${money(record.amount)}</td><td><a class="student-action" href="${vehicleLink(record.section, 'edit', record.id)}">Manage expense</a></td></tr>`).join('') || '<tr><td colspan="6">No vehicle expenses recorded for this branch selection.</td></tr>'}</tbody></table></div></section>`
}


export function renderReceptionFinance(data, issue, saved) {
  const students = data.students
  const expenses = data.expenses
  const balance = students.reduce((total, student) => total + (student.total_fee == null || student.amount_paid == null ? 0 : Math.max(0, cents(student.total_fee) - cents(student.amount_paid))), 0) / 100
  const cards = [['Recorded course fees', sum(students, 'total_fee')], ['Recorded collections', sum(students, 'amount_paid')], ['Outstanding balance', balance], ['Vehicle expenses', sum(expenses, 'cost')]]
  return `<section class="crm-intro"><h1>Finance - ${escapeHtml(data.branch.name)}</h1><p>Manage student fees and collections for your assigned branch.</p></section>
    ${saved === 'payment' ? '<p role="status">Account details saved.</p>' : ''}${issue?.message ? `<p role="alert">${escapeHtml(issue.message)}</p>` : ''}
    <div class="crm-summary-cards">${cards.map(([label, value]) => `<div class="crm-card crm-kpi"><div>${label}</div><strong>${money(value)}</strong></div>`).join('')}</div>
    <p>${students.filter(student => student.total_fee == null || student.amount_paid == null).length} student record(s) have incomplete fee details; their balances are excluded. All recorded dates are included.</p>
    <section class="crm-card crm-table reception-accounts" tabindex="0"><h2>Manage accounts</h2><table><thead><tr><th>Student</th><th>Total fee</th><th>Collected</th><th>Balance</th><th>Fee details</th></tr></thead><tbody>${students.map(student => `<tr><th>${escapeHtml(student.name)}<small>${escapeHtml(student.code)}</small></th><td>${money(student.total_fee)}</td><td>${money(student.amount_paid)}</td><td>${money(student.total_fee == null || student.amount_paid == null ? null : Math.max(0, cents(student.total_fee) - cents(student.amount_paid)) / 100)}</td><td><details class="payment-edit-section"><summary>Manage account</summary><form method="post" action="/dashboard?tab=finance&amp;fee-student=${student.id}" class="student-profile-form"><label>Total fee (₹)<input name="total_fee" type="number" min="0" max="99999999.99" step="0.01" value="${escapeHtml(student.total_fee ?? '')}" required></label><label>Amount paid so far (₹)<input name="amount_paid" type="number" min="0" max="99999999.99" step="0.01" value="${escapeHtml(student.amount_paid ?? '0')}" required></label><button type="submit">Save fee details</button></form></details></td></tr>`).join('') || '<tr><td colspan="5">No students in this branch.</td></tr>'}</tbody></table></section>
    <section class="crm-card crm-table" tabindex="0"><h2>Vehicle expenses</h2><p>Includes scheduled and completed maintenance. ${expenses.filter(item => item.cost == null).length} expense record(s) have no cost entered.</p><table><thead><tr><th>Date</th><th>Vehicle</th><th>Category</th><th>Cost</th></tr></thead><tbody>${[...expenses].sort((a, b) => String(b.date).localeCompare(String(a.date))).map(item => `<tr><td>${formatDate(item.date)}</td><td>${escapeHtml(item.vehicle)}</td><td>${escapeHtml(item.category)}</td><td>${money(item.cost)}</td></tr>`).join('') || '<tr><td colspan="4">No vehicle expenses in this branch.</td></tr>'}</tbody></table></section>`
}
