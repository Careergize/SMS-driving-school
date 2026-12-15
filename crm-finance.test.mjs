import test from 'node:test'
import assert from 'node:assert/strict'
import { renderDashboard } from './crm-dashboard.mjs'
import { studentListUrl } from './crm-students.mjs'
import { canAccessDashboard } from './staff-roles.mjs'

test('finance combines branch financial records without treating missing balances or proofs as collections', async () => {
  const calls = []
  const api = async path => {
    calls.push(path)
    if (path === '/api/auth/me/') return { role: 'manager' }
    if (path.startsWith('/api/branches/')) return [{ code: 'one', name: 'School', area: '' }]
    assert.match(path, /branch=one/)
    if (path.startsWith('/api/students/')) return [
      { id: 1, name: '<Student>', code: 'S1', branch: 'one', total_fee: '10000', amount_paid: '4000' },
      { id: 2, name: 'Missing', code: 'S2', branch: 'one', total_fee: '2000', amount_paid: null },
    ]
    if (path.startsWith('/api/vehicles/fuel/')) return { entries: [{ id: 3, filled_on: '2026-12-15', registration: 'CAR', litres: '10', total_expense: '1000.50', branch_name: 'School' }], summary: { total_expense: '1000.50', count: 1 } }
    if (path.startsWith('/api/vehicles/maintenance/')) return [{ id: 4, scheduled_on: '2026-12-16', registration: 'CAR', cost: '500', service_provider: '<Garage>' }]
    throw new Error(path)
  }
  const html = await renderDashboard(new URLSearchParams('tab=finance&branch=one'), api, 'admin')
  assert.match(html, /Finance<\/a>/)
  for (const value of ['12,000.00', '4,000.00', '6,000.00', '1,500.50']) assert.ok(html.includes(value), value)
  assert.match(html, /1 student record\(s\) have incomplete/)
  assert.match(html, /&lt;Garage&gt;/)
  assert.match(html, /tab=finance&amp;branch=one/)
  assert.match(html, /section=maintenance&amp;branch=one&amp;action=edit&amp;record=4/)
  assert.equal(calls.filter(path => path.startsWith('/api/students/')).length, 1)
  assert.equal(studentListUrl(new URLSearchParams('tab=finance&branch=one&student=1&action=edit')), '/dashboard?tab=finance&branch=one')
})

test('finance remains restricted to managers including payment edits', () => {
  for (const role of ['reception', 'instructor']) {
    assert.equal(canAccessDashboard(role, new URLSearchParams('tab=finance')), false)
    assert.equal(canAccessDashboard(role, new URLSearchParams('tab=finance&action=edit&student=1'), 'POST'), false)
  }
})
