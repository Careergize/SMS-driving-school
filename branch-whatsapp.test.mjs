import test from 'node:test'
import assert from 'node:assert/strict'
import { branchWhatsAppGroup, branchWhatsAppGroups } from './branch-whatsapp.mjs'
import { renderStudentLessons } from './crm-calendar.mjs'
import { renderDashboard } from './crm-dashboard.mjs'

test('school branch codes and existing branch labels resolve to the supplied invitations', () => {
  for (const group of branchWhatsAppGroups) {
    assert.equal(new URL(group.url).hostname, 'chat.whatsapp.com')
    for (const branch of [group.code, group.name, ...group.aliases]) assert.equal(branchWhatsAppGroup(branch)?.url, group.url, branch)
  }
  assert.equal(branchWhatsAppGroup('SMS-VCH').url, 'https://chat.whatsapp.com/FK4Smj8C6UBKKR5AERanzH')
  assert.equal(branchWhatsAppGroup('Peroorkada').url, 'https://chat.whatsapp.com/IPstBchDVcp8Tw8ovImIZx')
  assert.equal(branchWhatsAppGroup('Kulathoor').url, 'https://chat.whatsapp.com/CvoUVL1UeyLLiTFxr9p5Dm')
  assert.equal(branchWhatsAppGroup('Manacad').url, 'https://chat.whatsapp.com/KdTUTFQY13rDVJNVOdoYqH')
  assert.equal(branchWhatsAppGroup('Vembayam'), null)
  assert.equal(branchWhatsAppGroup(''), null)
})

test('student portal shows an important invite only for the assigned branch', () => {
  const render = branch => renderStudentLessons({ name: 'Learner', phone: '', branch, course: 'Manual', emergency_contact_phone: '9999999999' },
    { upcoming: [], history: [] }, { total: 0, completed: 0, remaining: 0, pending_fees: 0, payment_proofs: [] }, '', false,
    { today: '2026-12-15', history: [], attended: 0, late: 0, absent: 0, percentage: null }, [],
    { record: {}, documents: {}, statuses: [] }, '')
  for (const group of branchWhatsAppGroups) {
    const html = render(group.name)
    assert.match(html, /Important: join your branch WhatsApp group/)
    assert.ok(html.includes(`href="${group.url}" target="_blank" rel="noopener noreferrer"`))
    for (const other of branchWhatsAppGroups.filter(other => other !== group)) assert.ok(!html.includes(other.url))
  }
  assert.doesNotMatch(render('Vembayam'), /chat.whatsapp.com|Important: join/)
})

test('registration review defaults to the requested active branch', async () => {
  const api = async path => {
    if (path === '/api/auth/me/') return { role: 'manager' }
    if (path === '/api/enquiries/') return [{ id: 1, name: 'Learner', phone: '', email: '', programme: 'Manual', status: 'new', created_at: '2026-12-15T00:00:00Z', message: 'Student registration request\n\nDate of birth: 2000-01-01\n\nPreferred branch: Kulathoor (kulathoor)' }]
    if (path === '/api/branches/') return [{ code: 'kulathoor', name: 'Kulathoor', is_active: true }, { code: 'peroorkada', name: 'Peroorkada', is_active: true }]
    if (path === '/api/students/') return []
    throw new Error(path)
  }
  const html = await renderDashboard(new URLSearchParams('tab=enquiries'), api, 'admin')
  assert.match(html, /value="kulathoor" selected/)
  assert.doesNotMatch(html, /value="peroorkada" selected/)
})
