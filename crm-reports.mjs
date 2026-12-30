import { escapeHtml } from './backend-api.mjs'

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value)
const sum = (rows, field) => rows.reduce((total, row) => total + Math.round(Number(row[field] ?? 0) * 100), 0) / 100
const localDay = value => value ? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date(value)) : ''
const monthName = value => new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(value))
const courses = { manual: 'Manual car', automatic: 'Automatic car', 'two-wheeler': 'Two-wheeler (gear type not recorded)', 'two-wheeler-gear': 'Two-wheeler with gear', 'two-wheeler-auto': 'Two-wheeler without gear', 'practice-manual': 'Practice · Manual', 'practice-auto': 'Practice · Automatic', refresher: 'Practice (type not recorded)' }

export function buildReport(data, branches, selected, period, today) {
  const months = Array.from({ length: Number(period) }, (_, index) => {
    const date = new Date(today.slice(0, 7) + '-01T00:00:00Z')
    date.setUTCMonth(date.getUTCMonth() - Number(period) + index + 1)
    return date.toISOString().slice(0, 10)
  })
  const inPeriod = date => date && date >= months[0] && date.slice(0, 10) <= today
  const scope = rows => rows.filter(row => branches.some(branch => branch.id === row.branch) && (!selected || row.branch === selected.id))
  const students = scope(data.students)
  const instructors = scope(data.instructors)
  const vehicles = scope(data.vehicles)
  const lessons = scope(data.lessons)
  const fuel = scope(data.fuel.entries)
  const vehicleIds = new Set(vehicles.map(vehicle => vehicle.id))
  const maintenance = data.maintenance.filter(record => vehicleIds.has(record.vehicle))
  const licences = data.licences.rows.filter(row => branches.some(branch => branch.id === row.branch_code) && (!selected || row.branch_code === selected.id))
  const admissions = students.filter(student => inPeriod(student.enrolled_on))
  const periodLessons = lessons.filter(lesson => inPeriod(localDay(lesson.starts_at)))
  const attended = lesson => (lesson.student_attendance?.length ? lesson.student_attendance : [lesson]).some(mark => ['present', 'late'].includes(mark.attendance))
  const monthly = months.map(month => ({
    month,
    admissions: admissions.filter(student => student.enrolled_on.slice(0, 7) === month.slice(0, 7)).length,
    lessons: periodLessons.filter(lesson => localDay(lesson.starts_at).slice(0, 7) === month.slice(0, 7)).length,
    expenses: sum(fuel.filter(record => inPeriod(record.filled_on) && record.filled_on.slice(0, 7) === month.slice(0, 7)), 'total_expense')
      + sum(maintenance.filter(record => inPeriod(record.completed_on || record.scheduled_on) && (record.completed_on || record.scheduled_on).slice(0, 7) === month.slice(0, 7)), 'cost'),
  }))
  const financials = people => ({
    collections: sum(people, 'amount_paid'),
    pending: people.reduce((total, student) => total + (student.total_fee == null || student.amount_paid == null ? 0 : Math.max(0, Math.round(Number(student.total_fee) * 100) - Math.round(Number(student.amount_paid) * 100))), 0) / 100,
  })
  const tests = licences.filter(row => inPeriod(row.record.dl_test_date) && ['passed', 'failed'].includes(row.record.dl_result))
  return {
    students, instructors, vehicles, lessons, admissions, periodLessons, monthly, licences,
    ...financials(students),
    expenses: sum(fuel, 'total_expense') + sum(maintenance, 'cost'),
    delivered: periodLessons.filter(attended).length,
    testsTaken: tests.length,
    testsPassed: tests.filter(row => row.record.dl_result === 'passed').length,
    enquiries: data.enquiries.filter(row => inPeriod(localDay(row.created_at))).length,
    incompleteFees: students.filter(student => student.total_fee == null || student.amount_paid == null).length,
    unknownCosts: maintenance.filter(record => record.cost == null).length,
    comparison: branches.filter(branch => !selected || branch.id === selected.id).map(branch => {
      const people = students.filter(student => student.branch === branch.id)
      const ids = new Set(vehicles.filter(vehicle => vehicle.branch === branch.id).map(vehicle => vehicle.id))
      return { branch, students: people.length, admissions: admissions.filter(student => student.branch === branch.id).length,
        ...financials(people), expenses: sum(fuel.filter(record => record.branch === branch.id), 'total_expense') + sum(maintenance.filter(record => ids.has(record.vehicle)), 'cost') }
    }),
  }
}

export async function renderReports(filters, api, branches, selected, now = new Date()) {
  const period = ['1', '3', '6'].includes(filters.get('period')) ? filters.get('period') : '6'
  const today = localDay(now)
  const params = new URLSearchParams({ branch_active: 'true', ...(selected ? { branch: selected.id } : {}) })
  const [students, instructors, vehicles, lessons, fuel, maintenance, licences, enquiries] = await Promise.all([
    api('/api/students/?' + params), api('/api/instructors/?' + params), api('/api/vehicles/?' + params),
    api('/api/lessons/?' + params), api('/api/vehicles/fuel/?' + params), api('/api/vehicles/maintenance/?' + params),
    api('/api/students/licences/'), api('/api/enquiries/'),
  ])
  const report = buildReport({ students, instructors, vehicles, lessons, fuel, maintenance, licences, enquiries }, branches, selected, period, today)
  const link = (tab, values = {}) => escapeHtml('/dashboard?' + new URLSearchParams({ tab, ...(selected ? { branch: selected.id } : {}), ...values }))
  const cards = [
    ['Total branches', selected ? 1 : branches.length, 'Active branches', 'branches'],
    ['Total students', report.students.length, 'All registered students', 'students'],
    ['Active students', report.students.filter(student => student.status !== 'completed').length, 'Enrolled or in training', 'students'],
    ['New admissions', report.admissions.length, 'Selected reporting period', 'students'],
    ['Admissions today', report.students.filter(student => student.enrolled_on === today).length, today, 'students'],
    ['Total instructors', report.instructors.length, `${report.instructors.filter(row => row.status === 'active').length} active`, 'instructors'],
    ['Total vehicles', report.vehicles.length, `${report.vehicles.filter(row => row.status === 'active').length} active`, 'vehicles'],
    ['Classes today', report.lessons.filter(lesson => localDay(lesson.starts_at) === today).length, today, 'bookings', { date: today }],
    ['Driving tests scheduled', report.licences.filter(row => row.record.dl_result === 'pending' && row.record.dl_test_date >= today).length, 'Today and future dates', 'licences'],
    ['Recorded collections', money(report.collections), 'All dates · same as Finance', 'finance'],
    ['Pending payments', money(report.pending), 'Known balances · same as Finance', 'finance'],
    ['Recorded vehicle costs', money(report.expenses), 'All dates · fuel and maintenance', 'finance'],
  ]
  const maxAdmissions = Math.max(1, ...report.monthly.map(row => row.admissions))
  const meter = (label, value, total) => `<div class="crm-meter"><div><strong>${label}</strong><span>${value} / ${total}</span></div><progress aria-label="${label}" max="${Math.max(1, total)}" value="${value}"></progress><small>${total ? Math.round(100 * value / total) + '%' : 'No records in this period'}</small></div>`
  return `<section class="crm-intro"><h1>${filters.get('tab') === 'reports' || filters.get('tab') === 'operations' ? 'Reports' : 'Business overview'}</h1><p>Live figures from student records, lessons, licences, and Finance. Updated on each page load.</p></section>
    <form class="crm-filters" method="get" action="/dashboard">${['reports', 'operations'].includes(filters.get('tab')) ? '<input type="hidden" name="tab" value="reports">' : ''}
    <div><label for="report-branch">Branch</label><select id="report-branch" name="branch"><option value="">All active branches</option>${branches.map(branch => `<option value="${escapeHtml(branch.id)}"${selected?.id === branch.id ? ' selected' : ''}>${branch.label}</option>`).join('')}</select></div>
    <div><label for="report-period">Reporting period</label><select id="report-period" name="period">${[['1', 'This month'], ['3', 'Last 3 months'], ['6', 'Last 6 months']].map(([value, label]) => `<option value="${value}"${value === period ? ' selected' : ''}>${label}</option>`).join('')}</select></div><button>Apply filters</button><span>As of ${today} · IST</span></form>
    <div class="crm-section-title"><h2>Key metrics</h2><span>${selected?.label || 'All active branches'}</span></div>
    <div class="crm-kpis">${cards.map(([label, value, note, tab, values]) => `<a class="crm-card crm-kpi" href="${link(tab, values)}"><div><span>${label}</span></div><strong>${value}</strong><small>${note}</small></a>`).join('')}</div>
    <p>Student, instructor, vehicle and financial totals cover all recorded dates. The reporting period applies to admissions, lessons, test results and monthly costs below. ${report.incompleteFees} student record(s) have incomplete fees; unknown balances are excluded. ${report.unknownCosts} maintenance record(s) have no cost entered.</p>
    <div class="crm-section-title" id="analytics"><h2>Monthly reports</h2><span>${monthName(report.monthly[0].month)} – ${monthName(report.monthly.at(-1).month)}</span></div>
    <div class="crm-two"><section class="crm-card"><h3>Student admissions</h3><p>New enrolments by month, using each student's enrolment date.</p>${report.monthly.map(row => `<div class="crm-meter"><div><strong>${monthName(row.month)}</strong><span>${row.admissions} admissions</span></div><progress aria-label="Admissions in ${monthName(row.month)}" max="${maxAdmissions}" value="${row.admissions}"></progress></div>`).join('')}${!report.admissions.length ? '<p>No enrolments recorded in this period.</p>' : ''}</section>
    <section class="crm-card crm-table"><h3>Monthly activity and costs</h3><table aria-label="Monthly activity"><thead><tr><th>Month</th><th>Admissions</th><th>Classes scheduled</th><th>Vehicle costs</th></tr></thead><tbody>${report.monthly.map(row => `<tr><th>${monthName(row.month)}</th><td>${row.admissions}</td><td>${row.lessons}</td><td>${money(row.expenses)}</td></tr>`).join('')}</tbody></table><p>Vehicle costs use fuel dates and maintenance completion dates, or scheduled dates for unfinished work. Collections are cumulative in Finance; payment dates are not recorded for a monthly revenue chart.</p></section></div>
    <div class="crm-section-title" id="branches"><h2>Branch comparison</h2><span>Current totals and period admissions</span></div>
    <section class="crm-card crm-table"><table aria-label="Branch performance comparison"><thead><tr><th>Branch</th><th>Total students</th><th>Period admissions</th><th>Collections</th><th>Pending</th><th>Vehicle costs</th></tr></thead><tbody>${report.comparison.map(row => `<tr><th><a href="${escapeHtml('/dashboard?' + new URLSearchParams({ tab: 'reports', branch: row.branch.id, period }))}">${row.branch.label}</a></th><td>${row.students}</td><td>${row.admissions}</td><td>${money(row.collections)}</td><td>${money(row.pending)}</td><td>${money(row.expenses)}</td></tr>`).join('')}</tbody></table></section>
    <div class="crm-section-title"><h2>Training and licence results</h2><span>Selected reporting period</span></div><div class="crm-two"><section class="crm-card"><h3>Recorded outcomes</h3>${meter('Classes with attendance marked Present or Late', report.delivered, report.periodLessons.length)}${meter('Driving tests passed', report.testsPassed, report.testsTaken)}<p>${report.enquiries} enquiries received across the school in this period. Enquiries have no branch field, so a branch conversion rate cannot be calculated.</p></section>
    <section class="crm-card"><h3>Course distribution</h3><p>${report.admissions.length} admissions in the selected period. Students may be enrolled in more than one course.</p>${Object.entries(courses).map(([key, label]) => meter(label, report.admissions.filter(student => (student.courses?.length ? student.courses : [student.course]).includes(key)).length, report.admissions.length)).join('')}</section></div>`
}
