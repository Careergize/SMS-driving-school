import { escapeHtml } from './backend-api.mjs'

const dateLabel = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' })
const formatDate = value => dateLabel.format(new Date(`${value}T00:00:00Z`))

export function renderStaffAttendanceNotice(data, role) {
  if (!['reception', 'instructor'].includes(role)) return ''
  if (data.branch_required) return `<section class="staff-attendance-notice staff-attendance-attention" aria-label="Attendance setup"><span class="staff-attendance-notice-icon" aria-hidden="true">!</span><div><strong>Attendance setup needed</strong><p>Ask your admin to assign your branch before marking staff attendance.</p></div><a href="/dashboard?tab=staff-attendance">View details</a></section>`
  const today = data.today
  const todayRecord = data.records.find(record => record.date === today)
  const label = todayRecord ? (todayRecord.state === 'pending' ? 'Attendance request awaiting admin approval'
    : todayRecord.state === 'rejected' ? 'Attendance request was declined' : `Today marked ${todayRecord.kind}`)
    : 'Today’s attendance has not been marked yet'
  const detail = todayRecord?.state === 'rejected' ? todayRecord.rejection_reason : todayRecord?.reason
  const tone = todayRecord?.state === 'approved' ? 'complete' : todayRecord?.state === 'rejected' ? 'urgent' : 'attention'
  return `<section class="staff-attendance-notice staff-attendance-${tone}" aria-label="Your attendance notification">
    <span class="staff-attendance-notice-icon" aria-hidden="true">${todayRecord?.state === 'approved' ? '✓' : '!'}</span>
    <div><strong>${escapeHtml(label)}</strong><p>${escapeHtml(detail || 'Mark present or request leave. Previous days need admin approval.')}</p></div>
    <a href="/dashboard?tab=staff-attendance">Attendance &amp; notifications <span aria-hidden="true">↗</span></a>
  </section>`
}

export function renderStaffAttendance(data, role, issue) {
  if (role === 'manager') {
    const pending = data.pending ?? []
    return `<section class="crm-intro"><span class="crm-tag">STAFF RECORDS</span><h1 id="staff-attendance-title">Staff attendance</h1><p>Review requests to record attendance for a previous day.</p></section>
      ${issue?.message ? `<p class="staff-attendance-error" role="alert">${escapeHtml(issue.message)}</p>` : ''}
      <section class="staff-attendance-admin" aria-labelledby="staff-attendance-queue-title"><div class="staff-attendance-section-heading"><div><h2 id="staff-attendance-queue-title">Requests awaiting approval</h2><p>${pending.length} pending request${pending.length === 1 ? '' : 's'}</p></div><span class="staff-attendance-count">${pending.length}</span></div>
      ${pending.length ? `<div class="staff-attendance-request-list">${pending.map(item => `<article class="staff-attendance-request"><div class="staff-attendance-request-info"><h3>${escapeHtml(item.name)} <span>${escapeHtml(item.role)}</span></h3><p>${escapeHtml(item.branch)} · ${formatDate(item.date)} · ${escapeHtml(item.kind === 'leave' ? 'Leave' : 'Present')}</p><p class="staff-attendance-reason">${escapeHtml(item.reason || 'No reason supplied')}</p></div>
        <form class="staff-attendance-review" method="post" action="/dashboard?tab=staff-attendance&amp;action=review"><input type="hidden" name="id" value="${item.id}"><button name="decision" value="approve" type="submit">Approve</button><label>Rejection reason<input name="reason" maxlength="500" placeholder="Required to reject"></label><button class="staff-attendance-reject" name="decision" value="reject" type="submit">Reject</button></form></article>`).join('')}</div>`
        : '<p class="staff-attendance-empty">No staff attendance requests need approval.</p>'}</section>`
  }

  if (data.branch_required) return `<section class="crm-intro"><span class="crm-tag">MY WORKDAY</span><h1 id="staff-attendance-title">Attendance &amp; notifications</h1><p>Staff attendance is not configured yet.</p></section><section class="staff-attendance-self"><h2>Branch assignment needed</h2><p>Ask your admin to assign your branch under Users. You’ll be able to mark attendance and request previous day updates after that.</p></section>`

  const todayRecord = data.records.find(record => record.date === data.today)
  const submitted = issue?.submitted
  const history = data.records.filter(record => record.date !== data.today)
  return `<section class="crm-intro"><span class="crm-tag">MY WORKDAY</span><h1 id="staff-attendance-title">Attendance &amp; notifications</h1><p>${escapeHtml(data.branch || 'Your assigned branch')} · Mark today’s attendance or request approval for a previous day.</p></section>
    ${issue?.message ? `<p class="staff-attendance-error" role="alert">${escapeHtml(issue.message)}</p>` : ''}${issue?.submitted ? `<p class="staff-attendance-success" role="status">${escapeHtml(issue.submitted)}</p>` : ''}
    ${submitted ? `<p class="staff-attendance-success" role="status">${escapeHtml(submitted)}</p>` : ''}
    <section class="staff-attendance-self"><div class="staff-attendance-section-heading"><div><h2>Today · ${formatDate(data.today)}</h2><p>${todayRecord ? `${todayRecord.state === 'pending' ? 'Awaiting admin approval' : todayRecord.state === 'rejected' ? 'Request rejected' : 'Recorded'}${todayRecord.rejection_reason ? ` · ${escapeHtml(todayRecord.rejection_reason)}` : ''}` : 'Please mark your attendance before the end of your shift.'}</p></div><span class="staff-attendance-status ${todayRecord?.state || 'missing'}">${todayRecord ? escapeHtml(todayRecord.state === 'approved' ? (todayRecord.kind === 'leave' ? 'Leave' : 'Present') : todayRecord.state) : 'Not marked'}</span></div>
      ${todayRecord?.state === 'approved' ? '' : `<form class="staff-attendance-mark-form" method="post" action="/dashboard?tab=staff-attendance&amp;action=submit"><input type="hidden" name="date" value="${data.today}"><label>Today’s status<select name="kind"><option value="present">Present</option><option value="leave">On leave</option></select></label><label>Note (optional)<input name="reason" maxlength="500" placeholder="Add a short note"></label><button type="submit">Mark today</button></form>`}</section>
    <section class="staff-attendance-self staff-attendance-past"><div class="staff-attendance-section-heading"><div><h2>Request a previous day</h2><p>Admin approval is required before this attendance is added to your record.</p></div></div>
      <form class="staff-attendance-mark-form staff-attendance-past-form" method="post" action="/dashboard?tab=staff-attendance&amp;action=submit"><label>Date<input name="date" type="date" max="${data.today}" required></label><label>Status<select name="kind"><option value="present">Present</option><option value="leave">On leave</option></select></label><label class="staff-attendance-reason-field">Reason for late entry<textarea name="reason" maxlength="500" required rows="2" placeholder="Explain why you missed marking this date"></textarea></label><button type="submit">Send approval request</button></form></section>
    <section class="staff-attendance-self"><div class="staff-attendance-section-heading"><div><h2>Recent attendance &amp; requests</h2><p>Your records from the last 14 days.</p></div></div>${history.length ? `<div class="staff-attendance-history">${history.map(item => `<article><div><strong>${formatDate(item.date)}</strong><span>${escapeHtml(item.kind === 'leave' ? 'Leave' : 'Present')}${item.reason ? ` · ${escapeHtml(item.reason)}` : ''}</span></div><span class="staff-attendance-status ${item.state}">${escapeHtml(item.state === 'approved' ? 'Recorded' : item.state === 'pending' ? 'Pending approval' : 'Rejected')}</span>${item.rejection_reason ? `<p class="staff-attendance-rejection">${escapeHtml(item.rejection_reason)}</p>` : ''}</article>`).join('')}</div>` : '<p class="staff-attendance-empty">No previous attendance requests in the last 14 days.</p>'}</section>`
}
