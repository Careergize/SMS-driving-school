import { escapeHtml } from './backend-api.mjs'

export function winnerAction(filters) {
  if (filters.get('action') === 'add') return { action: 'add' }
  const id = filters.get('id')
  if (filters.get('action') === 'delete' && /^[1-9]\d{0,17}$/.test(id ?? '')) return { action: 'delete', id }
  return filters.get('action') === 'edit' && /^[1-9]\d{0,17}$/.test(id ?? '') ? { action: 'edit', id } : null
}

function winnerForm(winner = {}, editing = false, issue, reception = false) {
  const values = issue?.values ?? winner
  const input = (label, key, attrs = '') => `<label>${label}<input name="${key}" value="${escapeHtml(values[key] ?? '')}" ${attrs}></label>`
  return `<form class="winner-edit-form" method="post" enctype="multipart/form-data" action="/dashboard?tab=winners&amp;action=${editing ? `edit&amp;id=${winner.id}` : 'add'}">
    ${input('Winner name', 'name', 'required maxlength="120"')}
    ${input('Caption', 'caption', 'maxlength="240" placeholder="Celebrate their achievement"')}
    <label>${editing ? 'Replace photo (optional)' : 'Winner photo'}<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"${editing ? '' : ' required'}></label>
    ${reception ? '<p>New winners are published on the homepage automatically.</p>' : `${input('Display order (lower numbers first)', 'display_order', 'type="number" min="0" max="32767" required')}
    <label class="winner-publish"><input type="checkbox" name="is_active" value="true"${values.is_active ? ' checked' : ''}> Published on the homepage</label>`}
    <button type="submit">${editing ? 'Save winner' : 'Add winner'}</button>
  </form>`
}

export async function renderWinners(filters, api, issue) {
  const reception = api.role === 'reception'
  const winners = await api('/api/catalog/winners/')
  const editingId = filters.get('action') === 'edit' ? filters.get('id') : null
  return `<header class="crm-intro"><h1>Today’s Winners</h1><p>Upload winner photos and celebrate their achievements on the website.</p><a href="/#todays-winners" target="_blank" rel="noopener noreferrer">View the homepage section ↗</a></header>
    ${issue?.winner ? `<p class="error" role="alert">${escapeHtml(issue.winner)} Please choose the photo again if needed.</p>` : ''}
    ${filters.get('saved') === '1' ? '<p role="status">Winner saved. The homepage updates automatically.</p>' : ''}
    ${filters.get('deleted') === '1' ? '<p role="status">Winner deleted and removed from the homepage.</p>' : ''}
    <section class="crm-card winner-upload"><h2>Add a winner</h2><p>JPG, PNG or WebP, up to 3 MB. The first 12 published winners appear on the homepage. New uploads with the same display order appear first.</p>${winnerForm({ is_active: true, display_order: 0 }, false, !editingId ? issue : null, reception)}</section>
    <section aria-labelledby="winner-list-title"><h2 id="winner-list-title">${reception ? 'Published winners' : 'Manage winners'}</h2><div class="winner-admin-grid">${winners.map(winner => `<article class="crm-card winner-admin-card">
      <img src="/winner-photos/${winner.id}?v=${encodeURIComponent(winner.updated_at)}" alt="${escapeHtml(winner.name)}" loading="lazy">
      <h3>${escapeHtml(winner.name)}</h3><p>${winner.is_active ? 'Published' : 'Hidden from homepage'}</p>
      ${reception ? '' : `<details${String(editingId) === String(winner.id) && issue?.winner ? ' open' : ''}><summary>Edit photo, caption or publication</summary>${winnerForm(winner, true, String(editingId) === String(winner.id) ? issue : null)}</details>
      <form class="winner-delete-form" method="post" action="/dashboard?tab=winners&amp;action=delete&amp;id=${winner.id}" onsubmit="return confirm('Delete this winner and remove the photo from the homepage?')"><button type="submit">Delete winner</button></form>`}
    </article>`).join('') || '<p>No winners added yet.</p>'}</div></section>`
}
