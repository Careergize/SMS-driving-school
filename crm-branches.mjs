import { escapeHtml } from './backend-api.mjs'
import { branchWhatsAppGroup } from './branch-whatsapp.mjs'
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
  const search = (filters.get('branch-search') || '').trim()
  const status = ['active', 'inactive'].includes(filters.get('branch-status')) ? filters.get('branch-status') : ''
  const visible = branches.filter(branch => (!status || branch.is_active === (status === 'active'))
    && (!search || [branch.name, branch.code, branch.area, branch.address, branch.phone].some(value => String(value || '').toLowerCase().includes(search.toLowerCase()))))
  const pin = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
  const cards = visible.map(branch => {
    const group = branchWhatsAppGroup(branch.code) || branchWhatsAppGroup(branch.name)
    const phone = String(branch.phone || '').replace(/[^+0-9]/g, '')
    const whatsapp = String(branch.whatsapp || '').replace(/[^0-9]/g, '')
    const map = branch.map_query || branch.address || branch.area
    return `<article class="branch-location-card${branch.is_active ? '' : ' branch-location-inactive'}">
      <header><span class="branch-location-icon">${pin}</span><span class="branch-location-status${branch.is_active ? ' branch-location-active' : ''}">${branch.is_active ? 'Active' : 'Inactive'}</span></header>
      <div class="branch-location-heading"><span class="branch-location-code">${escapeHtml(branch.code)}</span><h3>${escapeHtml(branch.name)}</h3><p>${escapeHtml(branch.area || 'Location not added')}</p></div>
      <dl class="branch-location-details"><div><dt>Address</dt><dd>${escapeHtml(branch.address || 'Address not added')}</dd></div><div><dt>Phone</dt><dd>${phone ? `<a href="tel:${escapeHtml(phone)}">${escapeHtml(branch.phone)}</a>` : 'Phone not added'}</dd></div>${branch.contact_via ? `<div><dt>Main contact</dt><dd>${escapeHtml(branch.contact_via)}</dd></div>` : ''}</dl>
      ${group ? `<p class="branch-group-link"><a href="${group.url}" target="_blank" rel="noopener noreferrer">Student WhatsApp group</a></p>` : ''}
      <footer><a class="branch-edit-link" href="${list}&amp;action=edit&amp;id=${encodeURIComponent(branch.code)}">Edit branch</a>${map ? `<a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(map)}" target="_blank" rel="noopener noreferrer">Directions</a>` : ''}${whatsapp ? `<a href="https://wa.me/${whatsapp}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ''}</footer>
    </article>`
  }).join('')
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
  return `<section class="branch-directory" aria-labelledby="branches-title"><header class="branch-directory-hero"><div><span class="branch-directory-eyebrow">SCHOOL NETWORK</span><h1 id="branches-title">Branches</h1><p>Your locations, contacts, and branch settings in one place.</p></div><a class="branch-add-link" href="${list}&amp;action=add"><span aria-hidden="true">+</span> Add branch</a></header>
    ${filters.get('saved') === '1' ? '<p class="branch-save-message" role="status">Branch added successfully.</p>' : ''}
    <div class="branch-directory-summary" aria-label="Branch summary">${[['Total locations', branches.length], ['Active branches', branches.filter(branch => branch.is_active).length], ['Inactive branches', branches.filter(branch => !branch.is_active).length]].map(([label, total]) => `<div><strong>${total}</strong><span>${label}</span></div>`).join('')}</div>
    <form class="branch-directory-filters" method="get" action="/dashboard"><input type="hidden" name="tab" value="branches"><div><label for="branch-directory-search">Find a branch</label><input id="branch-directory-search" name="branch-search" type="search" placeholder="Search name, code, location or phone" value="${escapeHtml(search)}"></div><div><label for="branch-directory-status">Status</label><select id="branch-directory-status" name="branch-status"><option value="">All branches</option><option value="active"${status === 'active' ? ' selected' : ''}>Active</option><option value="inactive"${status === 'inactive' ? ' selected' : ''}>Inactive</option></select></div><button>Apply filters</button>${search || status ? `<a href="${list}">Clear</a>` : ''}</form>
    <div class="crm-section-title"><h2>Branch directory</h2><span>${visible.length} of ${branches.length} locations</span></div>
    <div class="branch-location-grid">${cards || `<section class="branch-directory-empty"><span class="branch-location-icon">${pin}</span><h3>${branches.length ? 'No matching branches' : 'Add your first location'}</h3><p>${branches.length ? 'Try a different search or clear the filters.' : 'Create a branch to manage its address, contact details, and status.'}</p><a href="${branches.length ? list : list + '&amp;action=add'}">${branches.length ? 'Clear filters' : 'Add branch'}</a></section>`}</div></section>${dialog}`
}
