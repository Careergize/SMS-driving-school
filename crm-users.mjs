import { escapeHtml } from './backend-api.mjs'
import { recordDialog, recordFields } from './crm-record-dialog.mjs'

export const userListUrl = '/dashboard?tab=users'
export const userAction = filters => {
  const action = filters.get('action')
  if (action === 'add') return { action }
  const id = filters.get('user')
  return /^[1-9]\d{0,17}$/.test(id || '') && ['edit', 'password', 'delete'].includes(action) ? { action, id } : null
}
export function readUserFields(fields, action) {
  if (action === 'delete') return {}
  if (action === 'password') return { password: fields.get('password') || '' }
  const values = Object.fromEntries(['username', 'first_name', 'last_name', 'email', 'role'].map(key => [key, (fields.get(key) || '').trim()]))
  values.is_active = fields.get('is_active') === 'true'
  if (action === 'add') values.password = fields.get('password') || ''
  return values
}

export async function renderUsers(filters, api, issue) {
  const users = await api('/api/auth/users/')
  const target = userAction(filters)
  const roles = { instructor: 'Instructor', reception: 'Reception' }
  let dialog = ''
  if (target) {
    const record = target.action === 'add' ? { role: 'reception', is_active: true } : await api(`/api/auth/users/${target.id}/`)
    const values = { ...record, role: record.staff_role || record.role, ...issue?.values }
    delete values.password
    const { input, select } = recordFields(values)
    const password = `<label>New password<input type="password" name="password" required minlength="8" maxlength="128" autocomplete="new-password"><small>Use at least 8 characters. Avoid common, entirely numeric, or username-based passwords.</small></label><label>Confirm password<input type="password" name="password_confirm" required minlength="8" maxlength="128" autocomplete="new-password"></label>`
    const action = `${userListUrl}&amp;action=${target.action}${target.id ? `&amp;user=${target.id}` : ''}`
    const titles = { add: 'Create staff user', edit: 'Edit staff user', password: 'Reset password', delete: 'Delete staff user' }
    const content = target.action === 'delete'
      ? `<p>Delete the login account for <strong>${escapeHtml(record.username)}</strong>? They will lose access immediately. Instructor profiles, students, and lessons remain in the school records.</p><button type="submit">Delete user</button>`
      : `<div class="student-edit-fields">${target.action === 'password' ? password : `${input('Username', 'username', 'required maxlength="150" autocomplete="off"')}${input('First name', 'first_name', 'maxlength="150"')}${input('Last name', 'last_name', 'maxlength="150"')}${input('Email', 'email', 'type="email" maxlength="254"')}${select('Role', 'role', Object.entries(roles), true)}${select('Account status', 'is_active', [['true', 'Active'], ['false', 'Inactive']], true)}${target.action === 'add' ? password : ''}`}</div><p class="student-form-note">${target.action === 'edit' ? 'Saving changes signs this user out. They can sign in again if the account is active.' : target.action === 'password' ? 'The old password and existing login sessions will stop working.' : 'Share the username and password privately. Instructor login accounts are separate from instructor directory profiles.'}</p><button type="submit">${target.action === 'add' ? 'Create user' : target.action === 'password' ? 'Reset password' : 'Save changes'}</button>`
    dialog = recordDialog(`${titles[target.action]}${target.id ? ' · ' + escapeHtml(record.username) : ''}`, userListUrl, `<form method="post" action="${action}" class="student-edit">${content}</form>`, issue)
  }
  return `<section class="crm-intro"><h1>Users</h1><p>Manage Instructor and Reception staff logins. Admin and manager accounts are protected.</p></section>${filters.get('saved') === '1' ? '<p class="branch-save-message" role="status">User account updated successfully.</p>' : ''}
    <div class="crm-section-title"><h2>Staff accounts</h2><span>${users.length} users · ${users.filter(user => user.is_active).length} active</span><a class="student-action" href="${userListUrl}&amp;action=add">Create user</a></div>
    <section class="crm-card crm-table" tabindex="0"><table aria-label="Staff login accounts"><thead><tr><th>Username</th><th>Name</th><th>Role</th><th>Email</th><th>Status</th><th>Actions</th></tr></thead><tbody>${users.map(user => `<tr><th>${escapeHtml(user.username)}</th><td>${escapeHtml([user.first_name, user.last_name].filter(Boolean).join(' ') || 'Not added')}</td><td>${roles[user.staff_role] || 'Unknown'}</td><td>${escapeHtml(user.email || 'Not added')}</td><td>${user.is_active ? 'Active' : 'Inactive'}</td><td><div class="user-account-actions">${[['edit', 'Edit'], ['password', 'Reset password'], ['delete', 'Delete']].map(([action, label]) => `<a class="student-action" href="${userListUrl}&amp;action=${action}&amp;user=${user.id}">${label}</a>`).join('')}</div></td></tr>`).join('') || '<tr><td colspan="6">No Instructor or Reception login accounts yet. Create a user to get started.</td></tr>'}</tbody></table></section>${dialog}`
}
