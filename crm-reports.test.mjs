import test from 'node:test'
import assert from 'node:assert/strict'
import { buildReport, renderReports } from './crm-reports.mjs'
import { renderDashboard } from './crm-dashboard.mjs'

const branches = [{ id: 'one', label: 'One' }, { id: 'two', label: 'Two' }]
const data = {
  students: [
    { id: 1, branch: 'one', enrolled_on: '2026-12-01', status: 'enrolled', course: 'manual', total_fee: '10000', amount_paid: '5000' },
    { id: 2, branch: 'one', enrolled_on: '2026-11-01', status: 'completed', course: 'automatic', total_fee: null, amount_paid: null },
    { id: 3, branch: 'two', enrolled_on: '2025-01-01', status: 'in-training', course: 'manual', total_fee: '20000', amount_paid: '12000' },
    { id: 4, branch: 'archived', enrolled_on: '2026-12-01', total_fee: '99999', amount_paid: '99999' },
  ],
  instructors: [{ branch: 'one', status: 'active' }],
  vehicles: [{ id: 7, branch: 'one', status: 'active' }, { id: 8, branch: 'two', status: 'active' }],
  lessons: [
    { branch: 'one', starts_at: '2026-12-14T19:00:00Z', student_attendance: [{ attendance: 'scheduled' }] },
    { branch: 'one', starts_at: '2026-12-01T04:30:00Z', attendance: 'scheduled', student_attendance: [{ attendance: 'late' }, { attendance: 'present' }] },
  ],
  fuel: { entries: [{ branch: 'one', filled_on: '2026-12-02', total_expense: '1000.50' }], summary: {} },
  maintenance: [{ vehicle: 7, completed_on: '2026-11-01', cost: '500' }, { vehicle: 8, scheduled_on: '2026-12-03', cost: '200' }],
  licences: { rows: [{ branch_code: 'one', record: { dl_test_date: '2026-12-01', dl_result: 'passed' } }, { branch_code: 'one', record: { dl_test_date: '2026-12-16', dl_result: 'pending' } }] },
  enquiries: [{ created_at: '2026-12-01T03:00:00Z' }],
}

test('live report reconciles current counts, Finance, dates, branches and actual outcomes', () => {
  const all = buildReport(data, branches, null, '3', '2026-12-15')
  assert.equal(all.students.length, 3)
  assert.equal(all.admissions.length, 2)
  assert.equal(all.collections, 17000)
  assert.equal(all.pending, 13000)
  assert.equal(all.expenses, 1700.50)
  assert.deepEqual(all.monthly.map(row => [row.admissions, row.lessons, row.expenses]), [[0, 0, 0], [1, 0, 500], [1, 2, 1200.50]])
  assert.equal(all.delivered, 1, 'a group class counts once')
  assert.equal(all.testsTaken, 1)
  assert.equal(all.testsPassed, 1)
  const one = buildReport(data, branches, branches[0], '1', '2026-12-15')
  assert.equal(one.students.length, 2)
  assert.equal(one.admissions.length, 1)
  assert.equal(one.collections, 5000)
  assert.equal(one.pending, 5000)
  assert.equal(one.expenses, 1500.50)
  assert.equal(one.monthly[0].lessons, 2, 'UTC evening lesson belongs to next IST day')
  assert.equal(one.comparison.length, 1)
  assert.equal(one.incompleteFees, 1)
})

test('report displays zero months and reads real API envelopes instead of snapshot tables', async () => {
  const calls = []
  const api = async path => {
    calls.push(path)
    if (path === '/api/auth/me/') return { role: 'manager' }
    if (path.startsWith('/api/branches/')) return branches.map(branch => ({ code: branch.id, name: branch.label }))
    if (path.startsWith('/api/vehicles/fuel/')) return data.fuel
    if (path.startsWith('/api/vehicles/maintenance/')) return data.maintenance
    if (path.startsWith('/api/students/licences/')) return data.licences
    for (const key of ['students', 'instructors', 'vehicles', 'lessons', 'enquiries']) if (path.startsWith(`/api/${key}/`)) return data[key]
    throw new Error('Unexpected API: ' + path)
  }
  const html = await renderReports(new URLSearchParams('tab=reports&period=3'), api, branches, null, new Date('2026-12-15T00:00:00Z'))
  assert.match(html, /0 admissions/)
  assert.match(html, /1 admissions/)
  assert.match(html, /17,000.00/)
  assert.doesNotMatch(html, /DEMO DATA|NaN/)
  for (const tab of ['reports', 'operations', 'overview']) {
    const dashboard = await renderDashboard(new URLSearchParams({ tab }), api, 'admin')
    assert.match(dashboard, /tab=reports/)
    assert.doesNotMatch(dashboard, /> Operations<\/a>|#operations/)
  }
  assert.ok(calls.every(path => !/^\/api\/(dashboard|reports|operations)\//.test(path)))
})
