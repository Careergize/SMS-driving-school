import test from 'node:test'
import assert from 'node:assert/strict'
import { renderDashboard } from './crm-dashboard.mjs'

function apiFor(role, failVehicles = false) {
  return async path => {
    if (path.startsWith('/api/auth/me/')) return { role, branch_id: 'one' }
    if (path.startsWith('/api/branches/')) return [{ code: 'one', name: 'Main branch', area: '' }]
    if (path.startsWith('/api/staff-attendance/')) return { branch_required: true }
    if (path.startsWith('/api/vehicles/') && failVehicles) throw new Error('Unavailable')
    if (path.startsWith('/api/lessons/')) return [{
      id: 1, branch: 'one', student: 1, students: [1], student_name: 'Learner',
      instructor_name: 'Teacher', starts_at: '2026-12-27T09:00:00+05:30',
      duration_minutes: 60, attendance: 'scheduled', learner_count: 1,
    }]
    return []
  }
}

for (const role of ['manager', 'reception', 'instructor']) {
  test('bookings dashboard renders for ' + role, async () => {
    const html = await renderDashboard(new URLSearchParams('tab=bookings&date=2026-12-27'), apiFor(role), 'Staff')
    assert.match(html, /Driving Lessons/)
    assert.match(html, /Weekly calendar/)
  })
}

test('bookings remains available when vehicle options fail', async () => {
  const html = await renderDashboard(new URLSearchParams('tab=bookings&date=2026-12-27'), apiFor('manager', true), 'Staff')
  assert.match(html, /Some scheduling options are temporarily unavailable/)
  assert.match(html, /Weekly calendar/)
})
