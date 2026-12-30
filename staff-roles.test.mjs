import test from 'node:test'
import assert from 'node:assert/strict'
import { canAccessDashboard, roleDashboardMarkup } from './staff-roles.mjs'
import { renderDashboard } from './crm-dashboard.mjs'

test('role navigation and direct actions enforce instructor and reception limits', () => {
  const filters = value => new URLSearchParams(value)
  assert.equal(canAccessDashboard('instructor', filters('tab=students')), false)
  assert.equal(canAccessDashboard('instructor', filters('tab=vehicles&action=add')), false)
  assert.equal(canAccessDashboard('instructor', filters('tab=bookings&action=mark-attendance'), 'POST'), true)
  assert.equal(canAccessDashboard('instructor', filters('tab=bookings&action=schedule'), 'POST'), true)
  assert.equal(canAccessDashboard('instructor', filters('tab=bookings&action=update-lesson&lesson=1'), 'POST'), true)
  assert.equal(canAccessDashboard('instructor', filters('tab=bookings&action=delete-lesson&lesson=1'), 'POST'), true)
  assert.equal(canAccessDashboard('reception', filters('tab=finance')), true)
  assert.equal(canAccessDashboard('manager', filters('tab=finance')), true)
  const html = '<nav aria-label="Dashboard sections"><a href="/dashboard?tab=bookings">Lessons</a><a href="/dashboard?tab=students">Students</a></nav><b>Staff</b>'
  assert.doesNotMatch(roleDashboardMarkup(html, 'instructor'), />Students</)
  assert.match(roleDashboardMarkup(html, 'instructor'), /<b>Instructor<\/b>/)
})

test('reception overview uses operational counts without requesting financial reports', async () => {
  const api = async path => {
    if (path === '/api/auth/me/') return { role: 'reception', branch_id: 'kulathoor' }
    if (path === '/api/staff-attendance/') return { records: [], today: '2026-12-20' }
    assert.ok(['/api/students/', '/api/instructors/', '/api/branches/', '/api/enquiries/'].includes(path), path)
    return []
  }
  const html = await renderDashboard(new URLSearchParams(), api, 'reception')
  assert.match(html, /Reception dashboard/)
  assert.doesNotMatch(html, /Revenue|Expenses|>Reports</)
})
