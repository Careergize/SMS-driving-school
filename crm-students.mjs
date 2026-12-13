import { escapeHtml } from './backend-api.mjs'
import { recordDialog, recordFields } from './crm-record-dialog.mjs'

export const courseLabels = { manual: 'Manual car', automatic: 'Automatic car', 'two-wheeler': 'Two-wheeler', refresher: 'Refresher' }
export const studentStatuses = { 'in-training': 'In training', enrolled: 'Enrolled', completed: 'Completed' }
const paymentLabels = { paid: 'Paid', partial: 'Balance pending', unpaid: 'Unpaid' }
export function studentPaymentStatus(student) {
  const total = Number(student.total_fee)
  const paid = Number(student.amount_paid)
  if (student.total_fee != null && student.amount_paid != null && Number.isFinite(total) && Number.isFinite(paid)) {
    if (paid >= total) return 'paid'
    if (paid > 0) return 'partial'
    return 'unpaid'
  }
  return student.payment === 'paid' ? 'paid' : 'unpaid'
}
export const studentPaymentLabel = student => paymentLabels[studentPaymentStatus(student)]
const attendanceLabels = { scheduled: 'Scheduled', present: 'Present', absent: 'Absent' }
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
const date = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' })
const lessonTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
const money = value => value == null ? 'Not recorded' : rupees.format(value)
const valueOr = (value, fallback = 'Not recorded') => escapeHtml(value || fallback)

export function studentListUrl(filters) {
  const params = new URLSearchParams({ tab: 'students' })
  for (const key of ['branch', 'payment', 'period', 'week', 'student-search']) {
    if (filters.get(key)) params.set(key, filters.get(key))
  }
  return '/dashboard?' + params
}

export function studentAction(filters) {
  const id = filters.get('student')
  const action = filters.get('action')
  if (action === 'add') return { action }
  if (/^[1-9][0-9]{0,17}$/.test(id ?? '') && ['view', 'edit', 'delete'].includes(action)) {
    return { id, action }
  }
  return null
}

function renderDetails(student) {
  const fields = [
    ['Student ID', escapeHtml(student.code)],
    ['Date of birth', student.birth_date ? date.format(new Date(student.birth_date)) : 'Not recorded'],
    ['Parivahan application number', valueOr(student.parivahan_application_number)],
    ['Joined', date.format(new Date(student.enrolled_on))],
    ['Branch', [student.branch_name, student.branch_area].filter(Boolean).map(escapeHtml).join(' · ')],
    ['Course', courseLabels[student.course]],
    ['Vehicle type', student.course === 'two-wheeler' ? 'Two-wheeler' : 'Four-wheeler'],
    ['Training status', studentStatuses[student.status]],
    ['Assigned instructor', valueOr(student.instructor_name, 'Unassigned')],
    ['Student phone', valueOr(student.phone)],
    ['Guardian / contact person', valueOr(student.guardian_name)],
    ['Guardian / contact number', valueOr(student.guardian_phone)],
    ['Emergency contact', valueOr(student.emergency_contact_name)],
    ['Emergency phone', valueOr(student.emergency_contact_phone)],
    ['Relationship', valueOr(student.emergency_contact_relationship)],
    ['Payment status', studentPaymentLabel(student)],
    ['Total fee', money(student.total_fee)],
    ['Amount paid', money(student.amount_paid)],
    ['Pending amount', money(student.pending_amount)],
  ]
  const lessons = student.lessons.map(lesson => `<li>
    <strong>${lessonTime.format(new Date(lesson.starts_at))}</strong>
    <span>${escapeHtml(lesson.instructor_name)} · ${lesson.duration_minutes} min · ${attendanceLabels[lesson.attendance]}${lesson.vehicle_registration ? ' · ' + escapeHtml(lesson.vehicle_registration) : ''}</span>
  </li>`).join('')
  const groups = [
    ['Student profile', fields.slice(0, 4)],
    ['Training &amp; branch', fields.slice(4, 9)],
    ['Contact details', fields.slice(9, 12)],
    ['Fees &amp; payment', fields.slice(12)],
  ]
  return `<div class="student-detail-view">
    <div class="student-profile-summary"><span class="student-profile-avatar" aria-hidden="true">${escapeHtml(student.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase())}</span><div><h3>${escapeHtml(student.name)}</h3><p>${escapeHtml(student.code)}</p></div><span class="student-training-badge">${studentStatuses[student.status] || escapeHtml(student.status)}</span></div>
    ${groups.map(([heading, items]) => `<section class="student-detail-section"><h3>${heading}</h3><dl class="student-details">${items.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl></section>`).join('')}
    <section class="student-detail-section student-payment-proofs"><h3>Fee payment screenshots</h3>
      ${student.payment_proofs?.length ? `<p>Verify each payment before updating Amount paid in Edit student. Submitted screenshots do not change the balance automatically.</p><ul>${student.payment_proofs.map(proof => `<li>${money(proof.amount)} · ${displayProofDate(proof.created_at)}${proof.reference ? ' · Reference: ' + escapeHtml(proof.reference) : ''} · <a href="/fee-proofs/${proof.id}" target="_blank" rel="noopener noreferrer">Download payment screenshot</a></li>`).join('')}</ul>` : '<p>No payment screenshots submitted.</p>'}
    </section>
    <section class="student-detail-section student-lessons"><h3>Class details</h3>
      ${lessons ? `<ul>${lessons}</ul>` : '<p>No classes have been scheduled.</p>'}
    </section></div>`
}

function displayProofDate(value) {
  return escapeHtml(new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(value)))
}

function renderEdit(student, branches, instructors, url, creating = false) {
  const { input, select } = recordFields(student)
  const instructorOptions = instructors.map(item => [item.id, escapeHtml(item.name)])
  if (student.instructor && !instructors.some(item => String(item.id) === String(student.instructor))) {
    instructorOptions.push([student.instructor, valueOr(student.instructor_name, 'Current instructor')])
  }
  const branchOptions = branches.map(branch => [branch.id, branch.label])
  if (student.branch && !branches.some(branch => branch.id === student.branch)) {
    branchOptions.push([student.branch, valueOr(student.branch_name, 'Current branch')])
  }
  return `<form method="post" action="${url}" class="student-edit student-profile-edit">
    <p class="student-edit-intro">Keep student, training and payment details up to date.</p>
    <fieldset class="student-edit-section"><legend>Student details</legend><div class="student-edit-fields">
      ${creating ? input('Student ID', 'code', 'maxlength="32"') : ''}
      ${input('Student name', 'name', 'required maxlength="120"')}
      ${input('Parivahan application number', 'parivahan_application_number', 'maxlength="40"')}
      ${input('Joining date', 'enrolled_on', 'type="date" required')}
    </div></fieldset>
    <fieldset class="student-edit-section"><legend>Training &amp; branch</legend><div class="student-edit-fields">
      ${select('Branch', 'branch', [['', 'Choose a branch'], ...branchOptions], true)}
      ${select('Course and vehicle type', 'course', [['', 'Choose a course'], ...Object.entries(courseLabels)], true)}
      ${input('Total classes planned', 'planned_classes', 'type="number" min="1" max="32767" placeholder="Not set"')}
      ${select('Training status', 'status', Object.entries(studentStatuses))}
      ${select('Assigned instructor', 'instructor', [['', 'Unassigned'], ...instructorOptions])}
    </div></fieldset>
    <fieldset class="student-edit-section"><legend>Contact details</legend><div class="student-edit-fields">
      ${input('Student phone', 'phone', 'type="tel" maxlength="32"')}
      ${input('Guardian / contact person', 'guardian_name', 'maxlength="120"')}
      ${input('Guardian / contact number', 'guardian_phone', 'type="tel" maxlength="32"')}
      ${input('Emergency contact name', 'emergency_contact_name', 'maxlength="120"')}
      ${input('Emergency contact number', 'emergency_contact_phone', 'type="tel" maxlength="32"')}
      ${input('Emergency contact relationship', 'emergency_contact_relationship', 'maxlength="60"')}
    </div></fieldset>
    <fieldset class="student-edit-section"><legend>Fees &amp; payment</legend><div class="student-edit-fields">
      ${input('Total fee (₹)', 'total_fee', 'type="number" min="0" max="99999999.99" step="0.01"')}
      ${input('Amount paid (₹)', 'amount_paid', 'type="number" min="0" max="99999999.99" step="0.01"')}
      ${select('Payment status', 'payment', [['paid', 'Paid'], ['unpaid', 'Unpaid / balance due']])}
    </div>
    <p class="student-form-note">Enter both payment amounts or leave both blank. When amounts are entered, the balance and payment status update automatically.</p>
    </fieldset>
    ${creating ? '<p class="student-form-note">Leave Student ID blank to generate one automatically.</p>' : ''}
    <div class="student-edit-footer"><span>Review the details before saving.</span><button type="submit">${creating ? 'Add student' : 'Save changes'}</button></div>
  </form>`
}

export async function renderStudentDialog(filters, api, branches, selected, issue) {
  const target = studentAction(filters)
  if (!target) return ''
  const { id, action } = target
  const list = escapeHtml(studentListUrl(filters))
  const url = mode => `${list}&amp;student=${id}&amp;action=${mode}`
  if (action === 'add') {
    const instructors = await api('/api/instructors/?branch_active=true')
    const enrolled_on = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
    const student = { branch: selected?.id, enrolled_on, status: 'enrolled', payment: 'unpaid', ...issue?.values }
    return recordDialog('Add student', list, renderEdit(student, branches, instructors, list + '&amp;action=add', true), issue)
  }
  let content
  let title
  try {
    const student = await api(`/api/students/${id}/`)
    title = `${{ view: 'Student details', edit: 'Edit student', delete: 'Delete student' }[action]} · ${escapeHtml(student.name)}`
    if (action === 'view') {
      content = `${renderDetails(student)}<a class="student-action" href="${url('edit')}">Edit student</a>`
    } else if (action === 'edit') {
      const instructors = await api('/api/instructors/?branch_active=true')
      content = renderEdit({ ...student, ...issue?.values }, branches, instructors, url('edit'))
    } else {
      content = `<p>Permanently delete <strong>${escapeHtml(student.name)}</strong> and their student record?</p>
        <p>Any linked driving lessons will also be deleted.</p>
        <form method="post" action="${url('delete')}"><button type="submit">Delete student</button></form>`
    }
  } catch (error) {
    if (error.status !== 404) throw error
    title = 'Student unavailable'
    content = '<p>This student record is no longer available.</p>'
  }
  return recordDialog(title, list, content, issue)
}

export function readStudentFields(fields) {
  const data = {}
  for (const key of ['code', 'name', 'parivahan_application_number', 'enrolled_on', 'branch', 'course', 'status', 'planned_classes', 'instructor', 'phone', 'guardian_name', 'guardian_phone', 'emergency_contact_name', 'emergency_contact_phone', 'emergency_contact_relationship', 'payment', 'total_fee', 'amount_paid']) {
    if (fields.has(key)) data[key] = fields.get(key)
  }
  for (const key of ['instructor', 'total_fee', 'amount_paid', 'planned_classes']) {
    if (data[key] === '') data[key] = null
  }
  return data
}
