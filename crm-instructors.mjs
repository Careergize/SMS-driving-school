import { escapeHtml } from './backend-api.mjs'
import { recordDialog, recordFields } from './crm-record-dialog.mjs'

export const instructorStatuses = { active: 'Active', 'on-leave': 'On leave', inactive: 'Inactive' }
const fields = ['code', 'name', 'mobile', 'emergency_contact_number', 'email', 'address', 'branch', 'experience_years', 'licence_number', 'licence_valid_until', 'joined_on', 'status']

export function instructorListUrl(filters) {
  const params = new URLSearchParams({ tab: 'instructors' })
  if (filters.get('branch')) params.set('branch', filters.get('branch'))
  return '/dashboard?' + params
}

export function instructorAction(filters) {
  const id = filters.get('instructor')
  const action = filters.get('action')
  if (action === 'add') return { action }
  if (/^[1-9][0-9]{0,17}$/.test(id ?? '') && ['view', 'edit', 'delete'].includes(action)) return { id, action }
  return null
}

export function readInstructorFields(form) {
  return Object.fromEntries(fields.filter(field => form.has(field)).map(field => [field, form.get(field)]))
}

function renderForm(record, branches, url, creating) {
  const { input, select } = recordFields(record)
  return `<form method="post" action="${url}" class="student-edit student-profile-edit instructor-profile-edit">
    <p class="student-edit-intro">Manage instructor details, branch assignment and licence information.</p>
    <fieldset class="student-edit-section"><legend>Instructor details</legend><div class="student-edit-fields">
      ${input('Instructor ID', 'code', creating ? 'maxlength="32"' : 'required maxlength="32"')}
      ${input('Full name', 'name', 'required maxlength="120"')}
    </div>
    ${creating ? '<p class="student-form-note">Leave Instructor ID blank to generate one automatically.</p>' : ''}
    </fieldset>
    <fieldset class="student-edit-section"><legend>Contact &amp; emergency</legend><div class="student-edit-fields">
      ${input('Mobile number', 'mobile', 'type="tel" required maxlength="32"')}
      ${input('Emergency contact number', 'emergency_contact_number', 'type="tel" maxlength="32" placeholder="Alternate contact in an emergency"')}
      ${input('Email', 'email', 'type="email" required maxlength="254"')}
      <label class="instructor-address">Address<textarea name="address" rows="2" required>${escapeHtml(record.address ?? '')}</textarea></label>
    </div></fieldset>
    <fieldset class="student-edit-section"><legend>Branch &amp; employment</legend><div class="student-edit-fields">
      ${select('Branch', 'branch', [['', 'Choose a branch'], ...branches.map(branch => [branch.id, branch.label])], true)}
      ${input('Years of experience', 'experience_years', 'type="number" required min="0" max="32767"')}
      ${input('Joining date', 'joined_on', 'type="date" required')}
      ${select('Employment status', 'status', Object.entries(instructorStatuses))}
    </div></fieldset>
    <fieldset class="student-edit-section"><legend>Driving licence</legend><div class="student-edit-fields">
      ${input('Driving licence number', 'licence_number', 'required maxlength="40"')}
      ${input('Licence valid until', 'licence_valid_until', 'type="date" required')}
    </div></fieldset>
    <div class="student-edit-footer"><span>Review the details before saving.</span><button type="submit">${creating ? 'Add instructor' : 'Save changes'}</button></div>
  </form>`
}

export async function renderInstructorDialog(filters, api, branches, selected, issue) {
  const target = instructorAction(filters)
  if (!target) return ''
  const { id, action } = target
  const list = escapeHtml(instructorListUrl(filters))
  const url = `${list}&amp;action=${action}${id ? `&amp;instructor=${id}` : ''}`
  if (action === 'add') {
    const record = { branch: selected?.id, experience_years: 0, status: 'active', ...issue?.values }
    return recordDialog('Add instructor', list, renderForm(record, branches, url, true), issue)
  }

  try {
    const instructor = await api(`/api/instructors/${id}/`)
    const name = escapeHtml(instructor.name)
    if (action === 'view') {
      const branch = branches.find(item => item.id === instructor.branch)
      const details = [
        ['Instructor ID', instructor.code], ['Full name', instructor.name],
        ['Mobile number', instructor.mobile], ['Emergency contact number', instructor.emergency_contact_number],
        ['Email', instructor.email], ['Address', instructor.address],
        ['Branch', branch?.label], ['Experience', `${instructor.experience_years} years`],
        ['Driving licence number', instructor.licence_number], ['Licence valid until', instructor.licence_valid_until],
        ['Joining date', instructor.joined_on], ['Employment status', instructorStatuses[instructor.status]],
      ]
      return recordDialog(`Instructor details · ${name}`, list,
        `<div class="student-detail-view"><section class="student-detail-section"><h3>Instructor information</h3><dl class="student-details">${details.map(([label, value]) => `<div><dt>${label}</dt><dd>${label === 'Branch' ? (value || escapeHtml(instructor.branch)) : escapeHtml(value || 'Not recorded')}</dd></div>`).join('')}</dl></section></div><a class="student-action" href="${list}&amp;instructor=${id}&amp;action=edit">Edit instructor</a>`, issue)
    }
    if (action === 'edit') {
      return recordDialog(`Edit instructor · ${name}`, list,
        renderForm({ ...instructor, ...issue?.values }, branches, url, false), issue)
    }
    return recordDialog(`Delete instructor · ${name}`, list,
      `<p>Permanently delete the record for <strong>${name}</strong> and their attendance marks?</p>
        <p>Instructors with linked driving lessons can be set to Inactive from the Edit form.</p>
        <form method="post" action="${url}"><button type="submit">Delete instructor</button></form>`, issue)
  } catch (error) {
    if (error.status !== 404) throw error
    return recordDialog('Instructor unavailable', list, '<p>This instructor record is no longer available.</p>', issue)
  }
}
