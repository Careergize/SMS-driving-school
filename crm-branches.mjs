import { escapeHtml } from './backend-api.mjs'
import { recordDialog, recordFields } from './crm-record-dialog.mjs'

export const branchListUrl = () => '/dashboard?tab=branches'
export const branchAction = filters => {
  const action = filters.get('action')
  const id = filters.get('id')
  if (action === 'add') return { action }
  return action === 'edit' && /^[A-Za-z0-9_-]{1,16}$/.test(id ?? '') ? { action, id } : null
}

export function readBranchFields(form) {
  return {
    code: (form.get('code') ?? '').trim(),
    name: (form.get('name') ?? '').trim(),
    area: (form.get('area') ?? '').trim(),
    address: (form.get('address') ?? '').trim(),
    phone: (form.get('phone') ?? '').trim(),
    whatsapp: (form.get('whatsapp') ?? '').trim(),
    map_query: (form.get('map_query') ?? '').trim(),
    contact_via: (form.get('contact_via') ?? '').trim(),

    is_active: form.get('is_active') === 'true',
  }
}

export async function renderBranches(filters, api, issue) {
  const branches = await api('/api/branches/')
  const list = branchListUrl()
  const rows = branches.map(branch => `<tr><th scope="row">${escapeHtml(branch.code)}</th>
    <td>${escapeHtml(branch.name)}</td><td>${escapeHtml(branch.area || 'â€”')}</td>
    <td>${escapeHtml(branch.address || '—')}</td><td>${escapeHtml(branch.phone || '—')}</td>
    <td>${branch.is_active ? 'Active' : 'Inactive'}</td><td><a href="${list}&amp;action=edit&amp;id=${encodeURIComponent(branch.code)}">Edit</a></td></tr>`).join('')
  let dialog = ''
  const action = branchAction(filters)
  if (action) {
    const editing = action.action === 'edit'
    const record = editing ? await api(`/api/branches/${encodeURIComponent(action.id)}/`) : { is_active: true }
    const { input, select } = recordFields({ ...record, ...issue?.values })
    dialog = recordDialog(editing ? 'Edit branch' : 'Add branch', list, `<form method="post" action="${list}&amp;action=${action.action}${editing ? `&amp;id=${encodeURIComponent(action.id)}` : ''}" class="student-edit">
      <div class="student-edit-fields">
        ${input('Branch name', 'name', 'required maxlength="100"')}
        ${input('Branch code', 'code', 'required maxlength="16" pattern="[A-Za-z0-9_-]+" title="Use letters, numbers, hyphens or underscores"' + (editing ? ' readonly' : ''))}
        ${input('Area / location', 'area', 'maxlength="100"')}
        ${input('Full address', 'address', 'maxlength="500"')}
        ${input('Phone number', 'phone', 'type="tel" maxlength="20" pattern="[+]?[0-9]{7,15}"')}
        ${input('WhatsApp number', 'whatsapp', 'type="tel" maxlength="20" pattern="[+]?[0-9]{7,15}"')}
        ${input('Google Maps search / address', 'map_query', 'maxlength="500"')}
        ${input('Contact via / main office', 'contact_via', 'maxlength="100"')}
        ${select('Status', 'is_active', [['true', 'Active'], ['false', 'Inactive']])}
      </div>
      <p class="student-form-note">Choose a unique branch code, such as B07. It cannot be changed after creation.</p>
      <button type="submit">${editing ? 'Save changes' : 'Add branch'}</button>
    </form>`, issue)
  }
  return `<section class="crm-intro" aria-labelledby="branches-title"><h1 id="branches-title">Branches</h1>
    <p>Manage your driving school locations.</p></section>
    ${filters.get('saved') === '1' ? '<p role="status">Branch added successfully.</p>' : ''}
    <div class="crm-section-title"><h2>Branch directory</h2><span>${branches.length} branches</span>
      <a class="student-action" href="${list}&amp;action=add">Add branch</a></div>
    <section class="crm-card crm-table" tabindex="0" aria-label="Scrollable branch directory">
      <table aria-label="Branch records"><thead><tr><th scope="col">Code</th><th scope="col">Name</th>
        <th scope="col">Area / location</th><th scope="col">Address</th><th scope="col">Phone</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="7">No branches yet. Add your first branch to get started.</td></tr>'}</tbody></table>
    </section>${dialog}`
}
