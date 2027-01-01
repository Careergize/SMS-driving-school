import { formatDate, formatDateTime, dateInputValue, parseDateInput } from './date-format.mjs'
import { escapeHtml } from './backend-api.mjs'
import { recordDialog, recordFields } from './crm-record-dialog.mjs'

export const courseLabels = { manual: 'Manual car', automatic: 'Automatic car', 'two-wheeler': 'Two-wheeler', 'two-wheeler-gear': 'Two-wheeler with gear', 'two-wheeler-auto': 'Two-wheeler without gear', 'practice-manual': 'Practice · Manual', 'practice-auto': 'Practice · Automatic', refresher: 'Practice (type not recorded)' }
export const studentCourseCodes = student => student.courses?.length ? student.courses : [student.course].filter(Boolean)
export const studentCourseNames = student => studentCourseCodes(student).map(code => courseLabels[code] || code).join(', ')
export function renderCourseChoices(selected = []) {
  const types = { manual: '4-wheeler', automatic: '4-wheeler', 'two-wheeler': 'Existing enrolment', 'two-wheeler-gear': '2-wheeler', 'two-wheeler-auto': '2-wheeler', refresher: 'Existing enrolment' }
  const option = (code, name, type) => `<label class="course-selection-option"><input type="checkbox" name="courses" value="${code}"${selected.includes(code) ? ' checked' : ''}><span><strong>${name}</strong><small>${type}</small></span></label>`
  return `<fieldset class="course-selection"><legend>Courses and vehicle types</legend><p>Select all courses that apply to this student.</p><input type="hidden" name="courses_present" value="true">
    <div class="course-selection-options">${Object.entries(courseLabels).filter(([code]) => !code.startsWith('practice-') && (!['two-wheeler', 'refresher'].includes(code) || selected.includes(code))).map(([code, name]) => option(code, name, types[code])).join('')}</div>
    <h4>Practice</h4><div class="course-selection-options">${option('practice-manual', 'Manual', 'Practice · 4-wheeler')}${option('practice-auto', 'Automatic', 'Practice · 4-wheeler')}</div>
    ${selected.includes('two-wheeler') ? '<p>Choose a gear option to update the existing two-wheeler enrolment.</p>' : ''}
  </fieldset>`
}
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
const date = { format: value => formatDate(value, 'UTC') }
const lessonTime = { format: value => formatDateTime(value) }
const money = value => value == null ? 'Not recorded' : rupees.format(value)
const valueOr = (value, fallback = 'Not recorded') => escapeHtml(value || fallback)

export function studentListUrl(filters) {
  const params = new URLSearchParams({ tab: ['payments', 'finance'].includes(filters.get('tab')) ? filters.get('tab') : 'students' })
  for (const key of ['branch', 'payment', 'period', 'week', 'student-search', 'student-status']) {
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
    ['Courses', studentCourseNames(student)],
    ['Vehicle types', [...new Set(studentCourseCodes(student).map(code => code.startsWith('two-wheeler') ? 'Two-wheeler' : 'Four-wheeler'))].join(', ')],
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
    ['Emergency contact', fields.slice(12, 15)],
  ]
  return `<div class="student-detail-view">
    <div class="student-profile-summary"><span class="student-profile-avatar" aria-hidden="true">${escapeHtml(student.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase())}</span><div><h3>${escapeHtml(student.name)}</h3><p>${escapeHtml(student.code)}</p></div><span class="student-training-badge">${studentStatuses[student.status] || escapeHtml(student.status)}</span></div>
    ${groups.map(([heading, items]) => `<section class="student-detail-section"><h3>${heading}</h3><dl class="student-details">${items.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl></section>`).join('')}
    <section class="student-detail-section student-lessons"><h3>Class details</h3>
      ${lessons ? `<ul>${lessons}</ul>` : '<p>No classes have been scheduled.</p>'}
    </section></div>`
}

function displayProofDate(value) {
  return escapeHtml(formatDate(value))
}

function renderEdit(student, branches, instructors, url, creating = false) {
  const { input, select } = recordFields(student)
  const instructorOptions = instructors.map(item => [item.id, escapeHtml(item.name)])
  if (student.instructor && !instructors.some(item => String(item.id) === String(student.instructor))) {
    instructorOptions.push([student.instructor, valueOr(student.instructor_name, 'Current instructor')])
  }
  const branchOptions = branches.map(branch => [branch.id, branch.label])
  const dateInput = (label, name, required) => `<label>${label}<input name="${name}" type="text" inputmode="numeric" placeholder="DD/MM/YYYY" pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" title="Enter a date as DD/MM/YYYY" value="${escapeHtml(dateInputValue(student[name]))}"${required ? ' required' : ''}></label>`
  if (student.branch && !branches.some(branch => branch.id === student.branch)) {
    branchOptions.push([student.branch, valueOr(student.branch_name, 'Current branch')])
  }
  return `<form method="post" action="${url}" class="student-edit student-profile-edit">
    <p class="student-edit-intro">Keep student, training and payment details up to date.</p>
    <fieldset class="student-edit-section"><legend>Student details</legend><div class="student-edit-fields">
      ${creating ? input('Student ID', 'code', 'maxlength="32"') : ''}
      ${input('Student name', 'name', 'required maxlength="120"')}
      ${dateInput('Date of birth', 'birth_date', creating)}
      ${input('Parivahan application number', 'parivahan_application_number', 'maxlength="40"')}
      ${dateInput('Joining date', 'enrolled_on', true)}
    </div></fieldset>
    <fieldset class="student-edit-section"><legend>Training &amp; branch</legend><div class="student-edit-fields">
      ${select('Branch', 'branch', [['', 'Choose a branch'], ...branchOptions], true)}
      ${renderCourseChoices(student.courses ?? studentCourseCodes(student))}
      <p>Set planned classes for each course in Attendance - Student training progress.</p>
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
      content = `${renderDetails(student)}<div class="student-profile-actions"><a class="student-action" href="${url('edit')}">Edit student</a><a class="student-profile-message" href="/dashboard?tab=messages&amp;student=${student.id}">Message student</a></div>`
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
  if (fields.has('courses_present') || fields.has('courses')) data.courses = fields.getAll('courses')
  for (const key of ['code', 'name', 'birth_date', 'parivahan_application_number', 'enrolled_on', 'branch', 'course', 'status', 'planned_classes', 'instructor', 'phone', 'guardian_name', 'guardian_phone', 'emergency_contact_name', 'emergency_contact_phone', 'emergency_contact_relationship', 'payment', 'total_fee', 'amount_paid']) {
    if (fields.has(key)) data[key] = fields.get(key)
  }
  for (const key of ['birth_date', 'instructor', 'total_fee', 'amount_paid', 'planned_classes']) {
    if (data[key] === '') data[key] = null
  }
  for (const key of ['birth_date', 'enrolled_on']) {
    if (data[key]) data[key] = parseDateInput(data[key]) ?? data[key]
  }
  return data
}
