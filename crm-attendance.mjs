import { formatDate } from './date-format.mjs'
import { renderReceptionAttendance } from './crm-reception-attendance.mjs'
import { escapeHtml } from './backend-api.mjs'

const labels = { present: 'Present', absent: 'Absent' }
const count = new Intl.NumberFormat('en-IN').format
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
const dateLabel = { format: value => formatDate(value, 'UTC') }
const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '') || value.startsWith('0000-')) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function attendanceFilters(filters) {
  const kind = ['instructors', 'reception'].includes(filters.get('kind')) ? filters.get('kind') : 'students'
  const period = ['month','range'].includes(filters.get('period')) ? filters.get('period') : 'day'
  const month = filters.get('month')
  const value = period === 'month' && month ? month + '-01' : filters.get('date')
  const status = filters.get('status')
  return {
    kind, period, date: validDate(value) ? value : today(),
    ...(period === 'range' ? { start: filters.get('start') || today(), end: filters.get('end') || today() } : {}),
    name: (filters.get('name') || '').trim().slice(0,100),
    status: ['present', 'absent', 'leave', 'pending', 'rejected'].includes(status) || (period === 'day' && status === 'unmarked') ? status : '',
  }
}

export function attendanceUrl({ status, ...filters }, branch) {
  const query = new URLSearchParams({ tab: 'attendance', ...filters })
  if (branch) query.set('branch', branch)
  if (status) query.set('status', status)
  return '/dashboard?' + query
}

export function trainingPlanFields(fields) {
  if (fields.has('planned_classes')) return { planned_classes: fields.get('planned_classes') || null }
  const entries = [...fields.entries()]
  const course_plans = Object.fromEntries(entries.filter(([key]) => key.startsWith('course_plan:')).map(([key, value]) => [key.slice(12), value || null]))
  const class_type_plans = {}
  for (const [key, value] of entries) {
    const match = /^class_(road|h):(.+)$/.exec(key)
    if (match && value !== '') (class_type_plans[match[2]] ??= {})[match[1]] = Number(value)
  }
  return { course_plans, ...(Object.keys(class_type_plans).length ? { class_type_plans } : {}) }
}

export function classHistoryCsv(history) {
  const cell = value => {
    let text = String(value ?? '')
    if (/^[\s]*[=+@-]/.test(text)) text = "'" + text
    return '"' + text.replaceAll('"', '""') + '"'
  }
  const rows = [['Student', 'Student code', 'Date', 'Course', 'Class type', 'Instructor', 'Attendance', 'Approved'],
    ...history.entries.map(e => [history.name, history.code, e.date, e.course,
      ({ road: 'Road class', h: 'H class', general: 'General class' })[e.class_type] || 'Not recorded',
      e.instructor, e.attendance, e.approved ? 'Yes' : 'No'])]
  return '\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n'
}

function shiftDate(value, period, offset) {
  const date = new Date(value)
  if (period === 'month') {
    date.setUTCDate(1)
    date.setUTCMonth(date.getUTCMonth() + offset)
  } else {
    date.setUTCDate(date.getUTCDate() + offset)
  }
  const shifted = date.toISOString().slice(0, 10)
  return validDate(shifted) ? shifted : value
}

function badge(status, compact = false) {
  const label = labels[status] || 'Unmarked'
  const content = compact ? { present: 'P', absent: 'A' }[status] || '–' : label
  return `<span class="attendance-badge attendance-${status || 'unmarked'}"${compact ? ` role="img" aria-label="${label}" title="${label}"` : ''}>${content}</span>`
}

function renderRows(data, filters, branchNames, url) {
  const { rows, days } = data
  const { status: filter, date } = filters
  const monthly = filters.period === 'month'
  const empty = `<tr><td colspan="${monthly ? days.length + 4 : 4}">No ${filters.kind} for this selection.</td></tr>`
  const visible = filter ? rows.filter(row => monthly
    ? Object.values(row.marks).includes(filter)
    : (row.marks[date] ?? 'unmarked') === filter) : rows
  return visible.map(row => {
    const identity = `<th scope="row">${escapeHtml(row.name)}<small>${escapeHtml(row.code)}</small></th>
      <td>${branchNames.get(row.branch) || escapeHtml(row.branch)}</td>`
    if (monthly) {
      const marks = Object.values(row.marks)
      const present = marks.filter(status => status === 'present').length
      const absent = marks.length - present
      return `<tr>${identity}<td>${present}</td><td>${absent}</td>
        ${days.map(day => `<td>${badge(row.marks[day], true)}</td>`).join('')}</tr>`
    }
    const status = row.marks[filters.date]
    const actions = filters.date <= data.today ? `<form class="attendance-actions" method="post" action="${url}">
      <input type="hidden" name="person" value="${row.id}">
      ${Object.entries(labels).map(([value, label]) => `<button name="status" value="${value}"${status === value ? ' disabled' : ''} aria-label="Mark ${escapeHtml(row.name)} ${label.toLowerCase()}">${label}</button>`).join('')}
    </form>` : '–'
    return `<tr>${identity}<td>${badge(status)}</td><td>${actions}</td></tr>`
  }).join('') || empty
}

function renderTraining(rows, url) {
  return `<section class="attendance-training" aria-labelledby="training-totals-title">
    <div class="crm-section-title"><h2 id="training-totals-title">Student training progress</h2><span>Full course totals</span></div>
    <p class="attendance-training-note">Completed classes are lessons marked Present or Late. Daily attendance marks are tracked separately. These totals include the full course, across all dates.</p>
    <div class="instructor-card-grid">${rows.map(row => {
      const plan = row.training
      if (!plan) return ''
      const display = value => value == null ? 'Not set' : count(value)
      return `<article class="instructor-card attendance-training-card"><div class="instructor-card-heading"><div><h3>${escapeHtml(row.name)}</h3><p>${escapeHtml(row.code)}</p></div></div>
        <p>All courses: ${display(plan.planned)} planned � ${display(plan.completed)} completed</p>
        ${(plan.courses?.length ? plan.courses : [plan]).map(part => `<section>
          ${part.label ? `<h4>${escapeHtml(part.label)}</h4>` : ''}
          <dl class="training-class-totals"><div><dt>Planned</dt><dd>${display(part.planned)}</dd></div><div><dt>Completed</dt><dd>${display(part.completed)}</dd></div><div><dt>Remaining</dt><dd>${display(part.remaining)}</dd></div></dl>
          ${part.progress != null ? `<progress aria-label="${escapeHtml(part.label || 'Course')} progress" value="${part.progress}" max="100">${part.progress}%</progress>` : ''}
          ${part.class_types ? `<div class="training-class-notes">${[['road','Road'],['h','H class']].map(([key, label]) => {
            const planned = part.class_types.planned?.[key]
            const completed = part.class_types[key]
            return `<span>${label}: ${count(completed)} completed${planned == null ? '' : ` / ${count(planned)} planned · ${count(Math.max(0, planned - completed))} left`}</span>`
          }).join('')}${part.class_types.unclassified ? `<span>${count(part.class_types.unclassified)} older classes without a type</span>` : ''}</div>` : ''}
          <div class="training-class-notes"><span>${count(part.upcoming)} upcoming / in progress</span><span>${count(part.absent)} absent classes</span><span>${count(part.awaiting_mark)} awaiting attendance</span></div>
        </section>`).join('')}
        ${plan.unassigned && ['completed', 'upcoming', 'absent', 'awaiting_mark'].some(key => plan.unassigned[key] > 0) ? `<p class="attendance-training-note">Course not identified: ${count(plan.unassigned.completed)} completed, ${count(plan.unassigned.upcoming)} upcoming, ${count(plan.unassigned.absent)} absent, ${count(plan.unassigned.awaiting_mark)} awaiting attendance. Included only in overall totals. Assign a matching vehicle to identify the course.</p>` : ''}
        <div class="training-plan-actions"><details class="training-plan-editor"><summary>Edit planned classes</summary><form method="post" action="${url}&amp;action=training-plan"><input type="hidden" name="person" value="${row.id}">
        ${(plan.courses?.length ? plan.courses : [plan]).map(part => `<label>${escapeHtml(part.label || 'Total classes planned')}<input type="number" name="${part.course ? `course_plan:${escapeHtml(part.course)}` : 'planned_classes'}" min="1" max="32767" step="1" value="${part.planned ?? (part.class_types?.planned ? 25 : '')}" placeholder="Total classes"></label>
          ${part.class_types ? ['road', 'h'].map(type => `<label>${type === 'road' ? 'Road classes' : 'H classes'}<input type="number" name="class_${type}:${escapeHtml(part.course)}" min="0" max="32767" step="1" value="${part.class_types.planned?.[type] ?? ''}"></label>`).join('') : ''}`).join('')}
        <button type="submit">Save plan</button><small>Road and H classes must add up to the car course total. Leave both blank if not decided.</small></form></details>
        <a href="${url}&amp;class-history=${row.id}#class-history">View class history</a></div>
      </article>`
    }).join('') || '<p class="crm-card">No students match this branch and date selection.</p>'}</div>
  </section>`
}

export async function renderAttendance(filters, api, branches, selected, issue) {
  const options = attendanceFilters(filters)
  const { kind, period, date, status: filter } = options
  const monthly = period !== 'day'
  const branch = selected?.id
  if (kind === 'reception') return renderReceptionAttendance(filters, api, branches, selected, issue, options, api.role)
  const url = (patch = {}) => escapeHtml(attendanceUrl({ ...options, ...patch }, branch))
  const historyId = filters.get('class-history')
  if (/^[1-9]\d{0,17}$/.test(historyId || '') && kind === 'students') {
    const history = await api('/api/attendance/class-history/' + historyId + '/')
    const download = `${url()}&amp;class-history=${historyId}&amp;download=csv`
    const typeLabel = { road: 'Road class', h: 'H class', general: 'General class' }
    return `<section class="crm-card crm-table" id="class-history"><div class="crm-section-title"><h1>Class history · ${escapeHtml(history.name)}</h1></div>
      <p>${escapeHtml(history.code)} · Only instructor-approved Present or Late lessons count as completed.</p>
      <div class="training-plan-actions"><a href="${url()}">Back to attendance</a><a href="${download}">Download CSV</a></div>
      <table><thead><tr><th>Date</th><th>Course</th><th>Class type</th><th>Instructor</th><th>Attendance</th><th>Approval</th></tr></thead><tbody>
      ${history.entries.map(entry => `<tr><td>${formatDate(entry.date)}</td><td>${escapeHtml(entry.course)}</td><td>${escapeHtml(typeLabel[entry.class_type] || 'Not recorded')}</td><td>${escapeHtml(entry.instructor)}</td><td>${escapeHtml(entry.attendance)}</td><td>${['present','late'].includes(entry.attendance) ? (entry.approved ? 'Approved' : 'Pending') : '–'}</td></tr>`).join('') || '<tr><td colspan="6">No lessons recorded.</td></tr>'}</tbody></table></section>`
  }
  const params = new URLSearchParams({ kind, period, date, branch_active: 'true', ...(period === 'range' ? { start: options.start, end: options.end } : {}) })
  if (branch) params.set('branch', branch)
  const data = await api(`/api/attendance/?${params}`)
  data.rows = data.rows.filter(row => (row.name + ' ' + row.code).toLowerCase().includes(options.name.toLowerCase()))
  const branchNames = new Map(branches.map(item => [item.id, item.label]))
  const marks = data.rows.flatMap(row => Object.values(row.marks))
  const present = marks.filter(status => status === 'present').length
  const absent = marks.length - present
  const cards = [
    ['Present', present, 'present', 'P'],
    ['Absent', absent, 'absent', 'A'],
  ]
  if (!monthly) cards.push(['Unmarked', data.rows.length - marks.length, 'unmarked', '–'])
  const heading = (monthly ? monthLabel : dateLabel).format(new Date(date))
  const next = shiftDate(date, monthly ? 'month' : 'day', 1)
  const previous = shiftDate(date, monthly ? 'month' : 'day', -1)
  const nextVisible = monthly ? next.slice(0, 7) <= data.today.slice(0, 7) : next <= data.today

  return `<section class="booking-heading">
    <div><h1>Attendance</h1><p>Review daily attendance by branch or see the full month.</p></div>
    </section>
    <nav class="attendance-options" aria-label="Attendance group and period">
      ${[['students', 'Students'], ['instructors', 'Instructors'], ...(api.role === 'manager' ? [['reception', 'Reception']] : [])].map(([value, label]) =>
        `<a href="${url({ kind: value })}"${kind === value ? ' aria-current="true"' : ''}>${label}</a>`).join('')}
      ${[['day', 'Daily'], ['month', 'Monthly'], ['range', 'Date range']].map(([value, label]) =>
        `<a href="${url({ period: value, status: value !== 'day' && filter === 'unmarked' ? '' : filter })}"${period === value ? ' aria-current="true"' : ''}>${label}</a>`).join('')}
    </nav>
    <form class="crm-filters" method="get" action="/dashboard">
      <input type="hidden" name="tab" value="attendance">
      <input type="hidden" name="kind" value="${kind}">
      <input type="hidden" name="period" value="${period}">
      ${filter ? `<input type="hidden" name="status" value="${filter}">` : ''}
      <div><label for="attendance-branch">Branch</label><select id="attendance-branch" name="branch">
        <option value="">All branches</option>
        ${branches.map(item => `<option value="${escapeHtml(item.id)}"${item.id === branch ? ' selected' : ''}>${branchNames.get(item.id)}</option>`).join('')}
      </select></div>
      <div><label for="attendance-name">Name</label><input id="attendance-name" name="name" placeholder="Search name or code" value="${escapeHtml(options.name)}"></div>
      ${period === 'range' ? `<div><label>Start date<input type="date" name="start" value="${escapeHtml(options.start)}" required></label></div><div><label>End date<input type="date" name="end" value="${escapeHtml(options.end)}" required></label></div>` : `<div><label for="attendance-date">${monthly ? 'Month' : 'Date'}</label>
        <input id="attendance-date" type="${monthly ? 'month' : 'date'}" name="${monthly ? 'month' : 'date'}" value="${monthly ? date.slice(0, 7) : date}" required>
      </div>`}<button type="submit">Apply filters</button>
    </form>
    ${issue ? `<p class="error" role="alert">${escapeHtml(issue.message)}</p>` : ''}
    <div class="crm-section-title attendance-heading">
      <h2>${period === 'range' ? formatDate(options.start) + ' to ' + formatDate(options.end) : heading}</h2>
      ${period === 'range' ? '' : `<nav class="attendance-options" aria-label="Attendance dates">
        <a href="${url({ date: previous })}">Previous ${period}</a>
        <a href="${url({ date: data.today })}">${monthly ? 'This month' : 'Today'}</a>
        ${nextVisible ? `<a href="${url({ date: next })}">Next ${period}</a>` : ''}
      </nav>`}
    </div>
    <section class="crm-summary-cards${monthly ? ' attendance-month-summary' : ''}" aria-label="${monthly ? 'Monthly attendance totals' : 'Daily attendance totals'}">
      ${cards.map(([label, total, status, icon]) => `<a class="crm-card crm-kpi crm-summary-card"
        href="${url({ status: filter === status ? '' : status })}"${filter === status ? ' aria-current="true"' : ''}>
        <div><span>${label}</span><i class="attendance-${status}" aria-hidden="true">${icon}</i></div>
        <strong>${count(total)}</strong>
      </a>`).join('')}
    </section>
    ${kind === 'students' ? renderTraining(data.rows, url()) : ''}
    ${monthly ? '<p class="attendance-summary">P = Present · A = Absent · – = No mark</p>' : ''}
    <section class="crm-card crm-table" tabindex="0" aria-label="Scrollable attendance records">
      <table class="${monthly ? 'attendance-month' : ''}" aria-label="${kind === 'students' ? 'Student' : 'Instructor'} attendance">
        <thead><tr><th scope="col">Name</th><th scope="col">Branch</th>
          ${monthly ? `<th scope="col">Days present</th><th scope="col">Days absent</th>${data.days.map(day =>
            `<th scope="col" title="${dateLabel.format(new Date(day))}">${Number(day.slice(-2))}</th>`).join('')}` : '<th scope="col">Attendance</th><th scope="col">Mark attendance</th>'}
        </tr></thead>
        <tbody>${renderRows(data, options, branchNames, url())}</tbody>
      </table>
    </section>`
}
