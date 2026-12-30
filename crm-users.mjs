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
  if (fields.has('branch')) values.branch = fields.get('branch') || null
  if (fields.has('instructor')) values.instructor = values.role === 'instructor' ? (fields.get('instructor') || null) : null
  values.is_active = fields.get('is_active') === 'true'
  if (action === 'add') values.password = fields.get('password') || ''
  return values
}

export async function renderUsers(filters, api, issue) {
  const users = await api('/api/auth/users/')
  const target = userAction(filters)
  const roles = { instructor: 'Instructor', reception: 'Reception' }
  const search = (filters.get('user-search') || '').trim()
  const roleFilter = Object.hasOwn(roles, filters.get('role')) ? filters.get('role') : ''
  const statusFilter = ['active', 'inactive'].includes(filters.get('status')) ? filters.get('status') : ''
  const visible = users.filter(user => (!roleFilter || user.staff_role === roleFilter)
    && (!statusFilter || user.is_active === (statusFilter === 'active'))
    && (!search || [user.username, user.first_name, user.last_name, user.email].some(value => String(value || '').toLowerCase().includes(search.toLowerCase()))))
  const accountCards = visible.map(user => {
    const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username
    const initials = name.split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase()
    const role = roles[user.staff_role] || 'Staff'
    const joined = user.date_joined && Number.isFinite(Date.parse(user.date_joined)) ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(user.date_joined)) : 'Not recorded'
    const url = action => `${userListUrl}&amp;action=${action}&amp;user=${user.id}`
    return `<article class="user-profile-card${user.is_active ? '' : ' user-profile-inactive'}"><div class="user-profile-top"><span class="user-avatar user-avatar-${user.staff_role === 'instructor' ? 'instructor' : 'reception'}" aria-hidden="true">${escapeHtml(initials)}</span><span class="user-status${user.is_active ? ' user-status-active' : ''}">${user.is_active ? 'Active' : 'Inactive'}</span></div>
      <div class="user-profile-identity"><h3>${escapeHtml(name)}</h3><p>@${escapeHtml(user.username)}</p><span class="user-role-label">${role}</span></div>
      <dl class="user-profile-details"><div><dt>Email address</dt><dd>${escapeHtml(user.email || 'No email added')}</dd></div><div><dt>Linked instructor</dt><dd>${escapeHtml(user.instructor_name || 'Not linked')}</dd></div><div><dt>Assigned branch</dt><dd>${escapeHtml(user.branch_name || 'Not assigned')}</dd></div><div><dt>Account created</dt><dd>${escapeHtml(joined)}</dd></div></dl>
      <div class="user-profile-actions"><a class="user-edit-button" href="${url('edit')}">Edit account</a><a class="user-reset-button" href="${url('password')}">Reset password</a><a class="user-delete-button" href="${url('delete')}">Delete</a></div></article>`
  }).join('')
  let dialog = ''
  if (target) {
    const record = target.action === 'add' ? { role: 'reception', is_active: true } : await api(`/api/auth/users/${target.id}/`)
    const branches = [
      ...(target.action === 'add' || target.action === 'edit' ? await api('/api/branches/') : []).map(branch => [branch.code, [branch.name, branch.is_active === false ? 'Inactive' : ''].filter(Boolean).join(' - ')]),
    ]
    const instructors = ['add', 'edit'].includes(target.action) ? await api('/api/instructors/') : []
    const values = { ...record, branch: record.branch_id || '', instructor: record.instructor_id || '', role: record.staff_role || record.role, ...issue?.values }
    delete values.password
    const { input, select } = recordFields(values)
    const password = `<label>New password<input type="password" name="password" required minlength="8" maxlength="128" autocomplete="new-password"><small>Use at least 8 characters. Avoid common, entirely numeric, or username-based passwords.</small></label><label>Confirm password<input type="password" name="password_confirm" required minlength="8" maxlength="128" autocomplete="new-password"></label>`
    const action = `${userListUrl}&amp;action=${target.action}${target.id ? `&amp;user=${target.id}` : ''}`
    const titles = { add: 'Create staff user', edit: 'Edit staff user', password: 'Reset password', delete: 'Delete staff user' }
    const content = target.action === 'delete'
      ? `<p>Delete the login account for <strong>${escapeHtml(record.username)}</strong>? They will lose access immediately. Instructor profiles, students, and lessons remain in the school records.</p><button type="submit">Delete user</button>`
      : `<div class="student-edit-fields">${target.action === 'password' ? password : `${input('Username', 'username', 'required maxlength="150" autocomplete="off"')}${input('First name', 'first_name', 'maxlength="150"')}${input('Last name', 'last_name', 'maxlength="150"')}${input('Email', 'email', 'type="email" maxlength="254"')}${select('Role', 'role', Object.entries(roles), true)}${select('Linked instructor (for instructor accounts)', 'instructor', [['', 'Select instructor profile'], ...instructors.map(person => [String(person.id), escapeHtml(person.name)])])}<p>Link each instructor login to its matching instructor profile to approve their lessons.</p>${select('Assigned branch', 'branch', [['', 'Not assigned - Finance unavailable'], ...branches])}<p>Reception Finance shows only this branch. Assign a branch to enable access.</p>${select('Account status', 'is_active', [['true', 'Active'], ['false', 'Inactive']], true)}${target.action === 'add' ? password : ''}`}</div><p class="student-form-note">${target.action === 'edit' ? 'Saving changes signs this user out. They can sign in again if the account is active.' : target.action === 'password' ? 'The old password and existing login sessions will stop working.' : 'Share the username and password privately. Link instructor accounts to their instructor directory profile.'}</p><button type="submit">${target.action === 'add' ? 'Create user' : target.action === 'password' ? 'Reset password' : 'Save changes'}</button>`
    dialog = recordDialog(`${titles[target.action]}${target.id ? ' · ' + escapeHtml(record.username) : ''}`, userListUrl, `<form method="post" action="${action}" class="student-edit user-account-form" data-user-action="${target.action}">${content}</form>`, issue).replace('class="student-dialog"', 'class="student-dialog user-account-dialog"')
  }
  return `<section class="branch-directory users-directory"><header class="branch-directory-hero"><div><span class="branch-directory-eyebrow">TEAM &amp; ACCESS</span><h1>Users</h1><p>One place to manage your team's logins and access.</p></div><a class="branch-add-link" href="${userListUrl}&amp;action=add"><span aria-hidden="true">+</span> Create user</a></header>
    ${filters.get('saved') === '1' ? '<p class="branch-save-message" role="status">User account updated successfully.</p>' : ''}
    <div class="branch-directory-summary user-directory-summary" aria-label="Staff account summary">${[['Total users', users.length], ['Active accounts', users.filter(user => user.is_active).length], ['Instructors', users.filter(user => user.staff_role === 'instructor').length], ['Reception', users.filter(user => user.staff_role === 'reception').length]].map(([label, total]) => `<div><strong>${total}</strong><span>${label}</span></div>`).join('')}</div>
    <form class="branch-directory-filters user-directory-filters" method="get" action="/dashboard"><input type="hidden" name="tab" value="users"><div><label for="user-directory-search">Find a team member</label><input id="user-directory-search" type="search" name="user-search" placeholder="Search name, username or email" value="${escapeHtml(search)}"></div><div><label for="user-directory-role">Role</label><select id="user-directory-role" name="role"><option value="">All roles</option>${Object.entries(roles).map(([key, label]) => `<option value="${key}"${roleFilter === key ? ' selected' : ''}>${label}</option>`).join('')}</select></div><div><label for="user-directory-status">Status</label><select id="user-directory-status" name="status"><option value="">All accounts</option><option value="active"${statusFilter === 'active' ? ' selected' : ''}>Active</option><option value="inactive"${statusFilter === 'inactive' ? ' selected' : ''}>Inactive</option></select></div><button>Apply filters</button>${search || roleFilter || statusFilter ? `<a href="${userListUrl}">Clear</a>` : ''}</form>
    <div class="crm-section-title"><h2>Staff accounts</h2><span>${visible.length} of ${users.length} users</span></div><div class="user-profile-grid">${accountCards || `<section class="branch-directory-empty"><h3>${users.length ? 'No matching team members' : 'Build your team'}</h3><p>${users.length ? 'Try a different name or adjust your filters.' : 'Create an Instructor or Reception account to give your team access.'}</p><a href="${users.length ? userListUrl : userListUrl + '&amp;action=add'}">${users.length ? 'Clear filters' : 'Create your first user'}</a></section>`}</div>
    <p class="user-protected-note"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/></svg> Admin and manager accounts are protected. Password resets and account edits sign the affected user out.</p></section>${dialog}`
}
