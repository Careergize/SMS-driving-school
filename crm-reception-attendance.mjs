import { formatDate } from './date-format.mjs'
import { escapeHtml } from './backend-api.mjs'
import { attendanceUrl } from './crm-attendance.mjs'

const dateLabel = { format: value => formatDate(value, 'UTC') }
const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const count = new Intl.NumberFormat('en-IN').format

export async function renderReceptionAttendance(filters, api, branches, selected, issue, options, role) {
  const { period, date, status } = options
  const monthly = period !== 'day'
  const branch = selected?.id
  const url = (patch = {}) => { const values = { ...options, ...patch }; const query = new URLSearchParams({ tab: 'attendance', kind: values.kind || 'reception', period: values.period, date: values.date, name: values.name || '', ...(values.period === 'range' ? {start: values.start || values.date, end: values.end || values.date} : {}) }); if (branch) query.set('branch', branch); if (values.status) query.set('status', values.status); return '/dashboard?' + escapeHtml(query.toString()) }
  const params = new URLSearchParams({ report: 'reception', period, date, ...(period === 'range' ? {start: options.start, end: options.end} : {}) })
  if (branch) params.set('branch', branch)
  const data = await api(`/api/staff-attendance/?${params}`)
  const branchNames = new Map(branches.map(item => [item.id, item.label]))
  const stateOf = mark => !mark ? 'unmarked' : mark.state === 'pending' ? 'pending' : mark.state === 'rejected' ? 'rejected' : mark.kind
  data.rows = data.rows.filter(row => (row.name + ' ' + row.code).toLowerCase().includes(options.name.toLowerCase()))
  const visible = data.rows.filter(row => !status || (monthly ? Object.values(row.marks).some(mark => stateOf(mark) === status) : stateOf(row.marks[date]) === status))
  const marks = data.rows.flatMap(row => monthly ? Object.values(row.marks) : [row.marks[date]].filter(Boolean))
  const countState = key => marks.filter(mark => stateOf(mark) === key).length
  const totals = [['present', 'Present', 'P'], ['leave', 'Leave', 'L'], ['pending', 'Awaiting approval', '…'], ['rejected', 'Rejected', '!']]
  if (!monthly) totals.push(['unmarked', 'Not marked', '–'])
  const allRecorded = countState('present') + countState('leave') + countState('pending') + countState('rejected')
  const cards = totals.map(([key, label, icon]) => {
    const total = key === 'unmarked' ? Math.max(0, data.rows.length - allRecorded) : countState(key)
    return `<a class="crm-card crm-kpi crm-summary-card" href="${url({ status: status === key ? '' : key })}"${status === key ? ' aria-current="true"' : ''}><div><span>${label}</span><i class="attendance-${key}" aria-hidden="true">${icon}</i></div><strong>${count(total)}</strong></a>`
  }).join('')
  const rows = visible.map(row => {
    const identity = `<th scope="row">${escapeHtml(row.name)}<small>${escapeHtml(row.code)}</small></th><td>${branchNames.get(row.branch) || escapeHtml(row.branch)}</td>`
    if (monthly) {
      const values = Object.values(row.marks)
      const present = values.filter(mark => stateOf(mark) === 'present').length
      const leave = values.filter(mark => stateOf(mark) === 'leave').length
      return `<tr>${identity}<td>${present}</td><td>${leave}</td>${data.days.map(day => {
        const state = stateOf(row.marks[day])
        const symbol = { present: 'P', leave: 'L', pending: '…', rejected: '!', unmarked: '–' }[state]
        return `<td><span class="attendance-badge attendance-${state}" title="${escapeHtml(state)}">${symbol}</span></td>`
      }).join('')}</tr>`
    }
    const mark = row.marks[date]
    const state = stateOf(mark)
    const label = { present: 'Present', leave: 'Leave', pending: 'Awaiting approval', rejected: 'Rejected', unmarked: 'Not marked' }[state]
    return `<tr>${identity}<td><span class="attendance-badge attendance-${state}">${label}</span>${mark?.rejection_reason ? `<small>${escapeHtml(mark.rejection_reason)}</small>` : ''}</td><td>${mark?.reason ? escapeHtml(mark.reason) : '–'}</td></tr>`
  }).join('') || `<tr><td colspan="${monthly ? data.days.length + 4 : 4}">No reception staff match this branch and date selection.</td></tr>`
  const selectedDate = new Date(date)
  const previousDate = new Date(selectedDate)
  if (monthly) previousDate.setUTCDate(1)
  if (monthly) previousDate.setUTCMonth(previousDate.getUTCMonth() - 1)
  else previousDate.setUTCDate(previousDate.getUTCDate() - 1)
  const previous = previousDate.toISOString().slice(0, 10)
  const nextDate = new Date(selectedDate)
  if (monthly) nextDate.setUTCDate(1)
  if (monthly) nextDate.setUTCMonth(nextDate.getUTCMonth() + 1)
  else nextDate.setUTCDate(nextDate.getUTCDate() + 1)
  const next = nextDate.toISOString().slice(0, 10)
  const nextVisible = monthly ? next.slice(0, 7) <= data.today.slice(0, 7) : next <= data.today
  const heading = (monthly ? monthLabel : dateLabel).format(new Date(date))
  return `<section class="booking-heading"><div><h1>Attendance</h1><p>Review student, instructor and reception attendance by branch and date.</p></div></section>
    <nav class="attendance-options" aria-label="Attendance group and period">${[['students', 'Students'], ['instructors', 'Instructors'], ...(role === 'manager' ? [['reception', 'Reception']] : [])].map(([value, label]) => `<a href="${url({ kind: value })}"${value === 'reception' ? ' aria-current="true"' : ''}>${label}</a>`).join('')}${[['day', 'Daily'], ['month', 'Monthly'], ['range', 'Date range']].map(([value, label]) => `<a href="${url({ period: value })}"${period === value ? ' aria-current="true"' : ''}>${label}</a>`).join('')}</nav>
    <form class="crm-filters" method="get" action="/dashboard"><input type="hidden" name="tab" value="attendance"><input type="hidden" name="kind" value="reception"><input type="hidden" name="period" value="${period}">
      <div><label for="attendance-branch">Branch</label><select id="attendance-branch" name="branch"><option value="">All branches</option>${branches.map(item => `<option value="${escapeHtml(item.id)}"${item.id === branch ? ' selected' : ''}>${branchNames.get(item.id)}</option>`).join('')}</select></div>
      <div><label>Name<input name="name" placeholder="Search name or code" value="${escapeHtml(options.name)}"></label></div>${period === 'range' ? `<div><label>Start date<input type="date" name="start" value="${escapeHtml(options.start)}" required></label></div><div><label>End date<input type="date" name="end" value="${escapeHtml(options.end)}" required></label></div>` : `<div><label for="attendance-date">${monthly ? 'Month' : 'Date'}</label><input id="attendance-date" type="${monthly ? 'month' : 'date'}" name="${monthly ? 'month' : 'date'}" value="${monthly ? date.slice(0, 7) : date}" required></div>`}<button type="submit">Apply filters</button></form>
    ${issue ? `<p class="error" role="alert">${escapeHtml(issue.message)}</p>` : ''}<div class="crm-section-title attendance-heading"><h2>${period === 'range' ? formatDate(options.start) + ' to ' + formatDate(options.end) : heading}</h2>${period === 'range' ? '' : `<nav class="attendance-options" aria-label="Attendance dates"><a href="${url({ date: previous })}">Previous ${period}</a><a href="${url({ date: data.today })}">${monthly ? 'This month' : 'Today'}</a>${nextVisible ? `<a href="${url({ date: next })}">Next ${period}</a>` : ''}</nav>`}</div>
    <section class="crm-summary-cards${monthly ? ' attendance-month-summary' : ''}" aria-label="Reception attendance totals">${cards}</section>${monthly ? '<p class="attendance-summary">P = Present · L = Leave · … = Awaiting approval · ! = Rejected · – = Not marked</p>' : ''}
    <section class="crm-card crm-table" tabindex="0" aria-label="Scrollable reception attendance records"><table class="${monthly ? 'attendance-month' : ''}" aria-label="Reception attendance"><thead><tr><th scope="col">Name</th><th scope="col">Branch</th>${monthly ? `<th scope="col">Days worked</th><th scope="col">Days on leave</th>${data.days.map(day => `<th scope="col" title="${dateLabel.format(new Date(day))}">${Number(day.slice(-2))}</th>`).join('')}` : '<th scope="col">Attendance</th><th scope="col">Note</th>'}</tr></thead><tbody>${rows}</tbody></table></section>`
}


