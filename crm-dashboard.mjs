import { formatDate } from './date-format.mjs'
import { renderReports } from './crm-reports.mjs'
import { renderUsers } from './crm-users.mjs'
import { renderMessages } from './crm-messages.mjs'
import { renderWinners } from './crm-winners.mjs'
import { renderReceptionFinance, renderFinance } from './crm-finance.mjs'
import { renderPayroll } from './crm-payroll.mjs'
import { renderPayments } from './crm-payments.mjs'
import { renderPaymentReviews } from './crm-payment-reviews.mjs'
import { readFileSync } from 'node:fs'
import { lessonDate, renderDrivingLessons } from './crm-calendar.mjs'
import { renderLicenceAdmin } from './crm-licences.mjs'
import { escapeHtml } from './backend-api.mjs'
import { renderAttendance } from './crm-attendance.mjs'
import { renderVehicles } from './crm-vehicles.mjs'
import { renderBranches } from './crm-branches.mjs'
import { instructorListUrl, instructorStatuses, renderInstructorDialog } from './crm-instructors.mjs'
import { studentCourseNames, renderCourseChoices, renderStudentDialog, studentListUrl, studentStatuses, studentPaymentStatus, studentPaymentLabel } from './crm-students.mjs'
import { canAccessDashboard, roleDashboardMarkup } from './staff-roles.mjs'
import { renderStaffAttendance, renderStaffAttendanceNotice } from './crm-staff-attendance.mjs'

export const dashboardStyles = readFileSync(new URL('./crm-dashboard.css', import.meta.url), 'utf8')

const count = new Intl.NumberFormat('en-IN').format

function branchSelect(branches, selected) {
  return `<label for="branch">Branch</label><select id="branch" name="branch"><option value="">All branches</option>${branches.map(branch => `<option value="${branch.id}"${selected === branch ? ' selected' : ''}>${branch.label}</option>`).join('')}</select>`
}

const displayDate = value => formatDate(value)

function renderStudents(branches, selected, filters, students, enquiries) {
  const search = (filters.get('student-search') || '').trim()
  const status = Object.hasOwn(studentStatuses, filters.get('student-status')) ? filters.get('student-status') : ''
  const list = escapeHtml(studentListUrl(filters))
  const visible = students.filter(student => (!status || student.status === status) && (!search || [student.name, student.code, student.phone, student.email].some(value => String(value || '').toLowerCase().includes(search.toLowerCase()))))
  const cards = visible.map(student => {
    const location = branches.find(branch => branch.id === student.branch)
    const initials = String(student.name || '').split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase()
    const joined = student.enrolled_on && Number.isFinite(Date.parse(student.enrolled_on)) ? displayDate(student.enrolled_on) : 'Not recorded'
    return `<article class="user-profile-card student-directory-card"><div class="user-profile-top"><span class="user-avatar user-avatar-instructor" aria-hidden="true">${escapeHtml(initials)}</span><span class="student-training-badge student-training-${escapeHtml(student.status)}">${escapeHtml(studentStatuses[student.status] || student.status)}</span></div>
      <div class="user-profile-identity"><h3>${escapeHtml(student.name)}</h3><p>${escapeHtml(student.code)}</p><span class="user-role-label">${escapeHtml(studentCourseNames(student))}</span></div>
      <dl class="user-profile-details"><div><dt>Branch</dt><dd>${location?.label || escapeHtml(student.branch)}</dd></div><div><dt>Enrolled on</dt><dd>${escapeHtml(joined)}</dd></div><div><dt>Phone</dt><dd>${escapeHtml(student.phone || 'Not added')}</dd></div><div><dt>Instructor</dt><dd>${escapeHtml(student.instructor_name || 'Not assigned')}</dd></div></dl>
      <div class="student-directory-actions"><a class="student-view-button" href="${list}&amp;student=${student.id}&amp;action=view" aria-label="View ${escapeHtml(student.name)}">View profile</a><a class="student-message-button" href="/dashboard?tab=messages&amp;student=${student.id}" aria-label="Message ${escapeHtml(student.name)}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-2 2V11.5A8.5 8.5 0 0 1 10.5 3h2a8.5 8.5 0 0 1 8.5 8.5Z"/><path d="M7 9h10M7 13h7"/></svg> Message</a><a href="${list}&amp;student=${student.id}&amp;action=edit" aria-label="Edit ${escapeHtml(student.name)}">Edit</a><a class="student-delete-link" href="${list}&amp;student=${student.id}&amp;action=delete" aria-label="Delete ${escapeHtml(student.name)}">Delete</a></div></article>`
  }).join('')
  return `<section class="branch-directory student-directory"><header class="branch-directory-hero"><div><span class="branch-directory-eyebrow">STUDENT MANAGEMENT</span><h1 id="students-title">Students</h1><p>Follow each learner's progress and stay in touch.</p></div><a class="branch-add-link" href="${list}&amp;action=add"><span aria-hidden="true">+</span> Add student</a></header>
    <div class="branch-directory-summary student-directory-summary" aria-label="Student summary">${[
      ['Total students', students.length, ''], ['Enrolled', students.filter(student => student.status === 'enrolled').length, 'enrolled'],
      ['In training', students.filter(student => student.status === 'in-training').length, 'in-training'],
      ['Completed', students.filter(student => student.status === 'completed').length, 'completed'],
      ['Enquiries', enquiries.filter(item => ['new', 'contacted'].includes(item.status)).length, null],
    ].map(([label, total, status]) => {
      const params = new URLSearchParams({ tab: status === null ? 'enquiries' : 'students', ...(selected ? { branch: selected.id } : {}), ...(status ? { 'student-status': status } : {}) })
      return `<a href="/dashboard?${escapeHtml(params.toString())}"><strong>${total}</strong><span>${label}</span></a>`
    }).join('')}</div>
    <form class="branch-directory-filters student-directory-filters" method="get" action="/dashboard"><input type="hidden" name="tab" value="students"><div><label for="student-name-search">Find a student</label><input id="student-name-search" name="student-search" type="search" value="${escapeHtml(search)}" placeholder="Search name, student ID, phone or email"></div><div>${branchSelect(branches, selected)}</div><div><label for="student-status-filter">Training status</label><select id="student-status-filter" name="student-status"><option value="">All statuses</option>${Object.entries(studentStatuses).map(([key, label]) => `<option value="${key}"${status === key ? ' selected' : ''}>${label}</option>`).join('')}</select></div><button>Apply filters</button>${search || status ? `<a href="/dashboard?tab=students${selected ? '&amp;branch=' + encodeURIComponent(selected.id) : ''}">Clear</a>` : ''}</form>
    <div class="crm-section-title"><h2>Student directory</h2><span>${visible.length} of ${students.length} students</span></div><div class="user-profile-grid student-directory-grid">${cards || '<section class="branch-directory-empty"><h3>No matching students</h3><p>Try a different search, branch, or training status.</p></section>'}</div></section>`
}

function renderInstructors(branches, selected, filters, instructors) {
  const list = escapeHtml(instructorListUrl(filters))
  const rows = instructors.map(instructor => {
    const location = branches.find(item => item.id === instructor.branch)
    const actions = [['view', 'View'], ['edit', 'Edit'], ['delete', 'Delete']].map(([action, label]) =>
      `<a class="student-action" href="${list}&amp;instructor=${instructor.id}&amp;action=${action}" aria-label="${label} ${escapeHtml(instructor.name)}">${label}</a>`).join('')
    return `<article class="instructor-card">
      <div class="instructor-card-heading"><span class="instructor-avatar" aria-hidden="true">${escapeHtml(instructor.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase())}</span>
        <div><h3>${escapeHtml(instructor.name)}</h3><p>${escapeHtml(instructor.code)}</p></div>
        <span class="instructor-status instructor-status-${escapeHtml(instructor.status)}">${instructorStatuses[instructor.status]}</span></div>
      <p class="instructor-card-branch">${location?.label ?? escapeHtml(instructor.branch)}</p>
      <p class="instructor-card-mobile">${escapeHtml(instructor.mobile)}</p>
      <div class="instructor-card-actions">${actions}</div></article>`
  })

  return `<section class="crm-intro" aria-labelledby="instructors-title">
      <h1 id="instructors-title">Instructors</h1>
      <p>View instructor contact, licence and employment details across the branch network.</p>
    </section>
    <form class="crm-filters" method="get" action="/dashboard">
      <input type="hidden" name="tab" value="instructors">
      <div>${branchSelect(branches, selected)}</div><button type="submit">Apply filters</button>
    </form>
    <div class="crm-section-title"><h2>Instructor directory</h2><span>${count(rows.length)} instructors</span>
      <a class="student-action" href="${list}&amp;action=add">Add instructor</a></div>
    <section class="instructor-card-grid" aria-label="Instructor directory">
      ${rows.join('') || '<p class="crm-card">No instructors for this selection.</p>'}
    </section>`
}

function pendingRegistration({ message, status }) {
  return typeof message === 'string' && message.startsWith('Student registration request\n') && ['new', 'contacted'].includes(status)
}

async function renderImportantNotifications(api) {
  const [expiryResult, enquiryResult, staffResult] = await Promise.allSettled([
    api('/api/vehicles/expiries/'),
    api('/api/enquiries/'),
    api('/api/staff-attendance/'),
  ])
  const expiry = expiryResult.status === 'fulfilled' ? expiryResult.value : null
  const enquiries = enquiryResult.status === 'fulfilled' ? enquiryResult.value : []
  const pending = enquiries.filter(pendingRegistration)
  const pendingStaff = staffResult.status === 'fulfilled' ? (staffResult.value.pending ?? []) : []
  const notifications = []
  if (pending.length) notifications.push({
    level: 'attention', title: `${count(pending.length)} registration${pending.length === 1 ? '' : 's'} awaiting approval`,
    detail: 'Review the student details and assign a branch.', href: '/dashboard?tab=enquiries', label: 'Review registrations',
  })
  for (const item of expiry?.notifications ?? []) {
    const days = Number(item.days_remaining)
    const when = days < 0 ? `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`
      : days === 0 ? 'Expires today' : `Expires in ${days} day${days === 1 ? '' : 's'}`
    notifications.push({
      level: item.status === 'Expired' ? 'urgent' : 'attention',
      title: `${escapeHtml(item.kind)} ${item.status === 'Expired' ? 'expired' : 'expiry coming up'}`,
      detail: `${escapeHtml(item.vehicle)} · ${escapeHtml(item.branch)} · ${when} (${displayDate(item.expiry)})`,
      href: '/dashboard?tab=vehicles', label: 'Open vehicles',
    })
  }
  if (!expiry && expiryResult.status === 'rejected') notifications.push({
    level: 'attention', title: 'Vehicle expiry alerts are unavailable',
    detail: 'Open the vehicle list to review document dates.', href: '/dashboard?tab=vehicles', label: 'Open vehicles',
  })
  if (pendingStaff.length) notifications.push({
    level: 'attention', title: `${pendingStaff.length} staff attendance request${pendingStaff.length === 1 ? '' : 's'} need approval`,
    detail: 'Staff are waiting for a decision on previous day attendance.',
    href: '/dashboard?tab=staff-attendance', label: 'Review requests',
  })
  return `<section class="dashboard-notifications" aria-labelledby="dashboard-notifications-title">
    <header class="dashboard-notifications-heading"><div><span class="dashboard-notifications-eyebrow">NEEDS ATTENTION</span><h2 id="dashboard-notifications-title">Important notifications</h2><p>Items that may need action from your team.</p></div>
      <span class="dashboard-notifications-count" aria-label="${notifications.length} notifications">${notifications.length}</span></header>
    ${notifications.length ? `<div class="dashboard-notification-list">${notifications.map(item => `<article class="dashboard-notification dashboard-notification-${item.level}">
      <span class="dashboard-notification-mark" aria-hidden="true">${item.level === 'urgent' ? '!' : '•'}</span><div class="dashboard-notification-copy"><h3>${item.title}</h3><p>${item.detail}</p></div>
      <a href="${item.href}">${item.label}<span aria-hidden="true"> ↗</span></a></article>`).join('')}</div>`
      : '<p class="dashboard-notifications-empty">You’re all caught up. No important notifications right now.</p>'}
  </section>`
}

function renderEnquiries(enquiries, branches, tab, issue, filters = new URLSearchParams(), students = []) {
  const enquiryUrl = (view = '') => {
    const params = new URLSearchParams({ tab: 'enquiries' })
    if (filters.get('branch')) params.set('branch', filters.get('branch'))
    if (view) params.set('enquiry-view', view)
    return escapeHtml('/dashboard?' + params)
  }
  const pending = enquiries.filter(pendingRegistration)
  const other = enquiries.filter(enquiry => !pendingRegistration(enquiry))
  const completedTab = filters.get('enquiry-view') === 'completed'
  const selectedBranch = filters.get('enquiry-branch') || ''
  const search = (filters.get('enquiry-search') || '').trim()
  const studentByCode = new Map(students.map(student => [student.registration ? `registration-${student.registration}` : student.code, student]))
  const visible = other.filter(enquiry => {
    if (['closed', 'rejected'].includes(enquiry.status) !== completedTab) return false
    if (!completedTab) return true
    const student = studentByCode.get(`registration-${enquiry.id}`)
    if (selectedBranch && student?.branch !== selectedBranch) return false
    return !search || [enquiry.name, enquiry.phone, enquiry.email, student?.name, student?.code].some(value => String(value || '').toLowerCase().includes(search.toLowerCase()))
  })
  const branchOptions = branches.filter(branch => branch.is_active !== false).map(({ code, name }) =>
    `<option value="${escapeHtml(code)}">${escapeHtml(name)}</option>`).join('')
  const statuses = { new: 'New', contacted: 'Processing', closed: 'Enquiry done', rejected: 'Rejected' }

  function renderCard(enquiry, review = false) {
    const { id, name, phone, email, programme, message, status, created_at } = enquiry
    const preferredBranch = message.match(/(?:^|\n)Preferred branch: [^\n]+ \(([A-Za-z0-9_-]{1,16})\)(?:\n|$)/)?.[1]
    const approvalBranchOptions = preferredBranch ? branchOptions.replace(`value="${preferredBranch}"`, `value="${preferredBranch}" selected`) : branchOptions
    const [, birthDate, notes] = message.match(/^Student registration request\r?\n\s*Date of birth: (\d{4}-\d{2}-\d{2})(?:\r?\n\s*([\s\S]+))?$/) ?? []
    const statusClass = ['new', 'contacted', 'closed', 'rejected'].includes(status) ? status : 'new'
    return `<article class="crm-card enquiry-card enquiry-card-${statusClass}" aria-labelledby="enquiry-${id}">
      <header class="enquiry-card-heading">
        <div><h3 id="enquiry-${id}">${escapeHtml(name)}</h3><p>${escapeHtml(programme)}</p></div>
        <span class="enquiry-status enquiry-status-${statusClass}">${escapeHtml(review ? 'Pending approval' : (statuses[status] ?? status))}</span>
      </header>
      <dl class="enquiry-details">
        <div><dt>Phone</dt><dd>${escapeHtml(phone)}</dd></div>
        ${email ? `<div><dt>Email</dt><dd>${escapeHtml(email)}</dd></div>` : ''}
        ${birthDate ? `<div><dt>Date of birth</dt><dd>${displayDate(birthDate)}</dd></div>` : ''}
        <div><dt>Received</dt><dd>${displayDate(created_at)}</dd></div>
        ${enquiry.branch ? `<div><dt>Branch</dt><dd>${escapeHtml(branches.find(branch => branch.code === enquiry.branch)?.name || enquiry.branch)}</dd></div>` : studentByCode.has(`registration-${id}`) ? `<div><dt>Branch</dt><dd>${escapeHtml(branches.find(branch => branch.code === studentByCode.get(`registration-${id}`).branch)?.name || studentByCode.get(`registration-${id}`).branch)}</dd></div>` : '<div><dt>Branch</dt><dd>Unassigned</dd></div>'}
      </dl>
      ${(birthDate ? notes : message) ? `<p class="enquiry-message">${escapeHtml(birthDate ? notes : message)}</p>` : ''}
      ${status === 'rejected' ? `<p class="enquiry-message"><strong>Rejection reason:</strong> ${escapeHtml(enquiry.rejection_reason || 'Not recorded')}</p>` : ''}
      ${review && status !== 'closed' ? '<button class="enquiry-processing" type="button" disabled>Processing</button>' : ''}
      ${!message.startsWith('Student registration request\n') ? `<form class="enquiry-update" method="post" action="/dashboard?tab=enquiries&amp;update-enquiry=${id}">
        ${!enquiry.branch ? `<label>Assign branch<select name="branch"><option value="">Unassigned</option>${branchOptions}</select></label>` : ''}
        <label>Status<select name="status" aria-label="Enquiry status for ${escapeHtml(name)}">
          ${[['new', 'New'], ['contacted', 'Processing'], ['closed', 'Enquiry done']].map(([value, label]) => `<option value="${value}"${status === value ? ' selected' : ''}>${label}</option>`).join('')}
        </select></label>
        <button class="enquiry-whatsapp" type="submit">Save status</button>
      </form>` : ''}
      ${review ? `<details class="enquiry-rejection"${String(issue?.rejectionId) === String(id) ? ' open' : ''}>
        <summary>Reject registration</summary>
        <form class="enquiry-approval" method="post" action="/dashboard?tab=${tab}&amp;reject=${id}">
          <label>Reason for rejection<textarea name="reason" required maxlength="1000" rows="3" placeholder="Explain why this registration is being rejected">${String(issue?.rejectionId) === String(id) ? escapeHtml(issue.rejectionReason || '') : ''}</textarea></label>
          <button type="submit" aria-label="Reject registration for ${escapeHtml(name)}">Reject registration</button>
        </form>
      </details>` : ''}
      ${review ? `<form class="enquiry-approval" method="post" action="/dashboard?tab=${tab}&amp;approve=${id}">
        <label>Branch<select name="branch" required><option value="">Select branch</option>${approvalBranchOptions}</select></label>
        ${renderCourseChoices([])}
        <button type="submit" aria-label="Approve registration for ${escapeHtml(name)}">Approve</button>
      </form>` : ''}
    </article>`
  }

  return `<div class="enquiry-inbox${tab === 'enquiries' ? ' enquiry-inbox-primary' : ''}">
    ${tab === 'enquiries' ? '<header class="crm-intro"><h1>Enquiries</h1><p>Review student registrations and other requests from the website.</p></header>' : ''}
    ${issue?.approval ? `<p class="error" role="alert">${escapeHtml(issue.approval)}</p>` : ''}
    ${filters.get('rejected') === '1' ? '<p role="status">Registration rejected. The reason has been saved in Enquiries → Completed.</p>' : ''}
    <section aria-labelledby="pending-registrations">
      <div class="enquiry-section-heading"><h2 id="pending-registrations">Pending registrations</h2><span>${pending.length} awaiting approval</span></div>
      ${pending.length ? `<div class="enquiry-grid">${pending.map(enquiry => renderCard(enquiry, true)).join('')}</div>` : '<p class="crm-card enquiry-empty">No registrations are waiting for approval.</p>'}
    </section>
    ${tab === 'enquiries' ? `<section aria-labelledby="other-enquiries">
      <nav class="enquiry-tabs" aria-label="Enquiry status">
        <a href="${enquiryUrl()}"${!completedTab ? ' aria-current="page"' : ''}>Other enquiries (${other.filter(enquiry => !['closed', 'rejected'].includes(enquiry.status)).length})</a>
        <a href="${enquiryUrl('completed')}"${completedTab ? ' aria-current="page"' : ''}>Completed (${other.filter(enquiry => ['closed', 'rejected'].includes(enquiry.status)).length})</a>
      </nav>
      <div class="enquiry-section-heading"><h2 id="other-enquiries">${completedTab ? 'Completed enquiries' : 'Other enquiries'}</h2></div>
      ${completedTab ? `<form class="crm-filters" method="get" action="/dashboard">
        <input type="hidden" name="tab" value="enquiries"><input type="hidden" name="enquiry-view" value="completed">
        <div><label for="enquiry-branch">Branch</label><select id="enquiry-branch" name="enquiry-branch"><option value="">All branches</option>${branches.map(branch => `<option value="${escapeHtml(branch.code)}"${selectedBranch === branch.code ? ' selected' : ''}>${escapeHtml(branch.name)}</option>`).join('')}</select></div>
        <div><label for="enquiry-search">Search students</label><input id="enquiry-search" name="enquiry-search" type="search" value="${escapeHtml(search)}" placeholder="Name, phone, email or student code"></div>
        <button type="submit">Search</button><a href="/dashboard?tab=enquiries&amp;enquiry-view=completed">Clear filters</a>
      </form>` : ''}
      ${visible.length ? `<div class="enquiry-grid">${visible.map(enquiry => renderCard(enquiry)).join('')}</div>` : `<p class="crm-card enquiry-empty">${completedTab ? 'No completed enquiries match your filters.' : 'No open enquiries received.'}</p>`}
    </section>` : ''}
  </div>`
}

function renderStudentKeys(students, branches, filters, issue) {
  const branch = filters.get('branch') || ''
  const search = (filters.get('search') || '').trim()
  const visible = students.filter(student => (!branch || student.branch === branch)
    && (!search || [student.name, student.code, student.phone].some(value => String(value || '').toLowerCase().includes(search.toLowerCase()))))
  return `<header class="crm-intro"><h1>Student keys</h1><p>Issue a short code using the student’s first name and four random digits, such as Akhil4821. Share it privately. Issuing a new code replaces the previous one.</p></header>
    ${issue?.approval ? `<p class="error" role="alert">${escapeHtml(issue.approval)}</p>` : ''}
    <form class="crm-filters" method="get" action="/dashboard"><input type="hidden" name="tab" value="student-keys">
      <div><label for="key-branch">Branch</label><select id="key-branch" name="branch"><option value="">All branches</option>${branches.map(item => `<option value="${escapeHtml(item.code)}"${branch === item.code ? ' selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}</select></div>
      <div><label for="key-search">Search students</label><input id="key-search" name="search" type="search" value="${escapeHtml(search)}" placeholder="Name, phone or student code"></div>
      <button type="submit">Search</button><a href="/dashboard?tab=student-keys">Clear filters</a>
    </form>
    <div class="enquiry-grid">${visible.map(student => `<article class="crm-card enquiry-card">
      <h2>${escapeHtml(student.name)}</h2><p>${escapeHtml(student.code)} · ${escapeHtml(branches.find(item => item.code === student.branch)?.name || student.branch)}</p>
      <p>${escapeHtml(student.phone)}</p><form class="student-key-actions" method="post" action="/dashboard?tab=student-keys&amp;issue-access=${encodeURIComponent(student.id)}">
        ${!student.birth_date ? `<label class="student-key-birth-date">Date of birth<input type="date" name="birth_date" max="${new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Kolkata'}).format(new Date())}" required><small>Required for student login. This will be saved to their record.</small></label>` : ''}
        <button type="submit" name="delivery" value="show">Issue &amp; show code</button>
        <button class="enquiry-whatsapp" type="submit" name="delivery" value="whatsapp">Issue code via WhatsApp</button>
      </form></article>`).join('') || '<p class="crm-card enquiry-empty">No students match your filters.</p>'}</div>`
}

function dashboardShell(content, tab, query, username) {
  const overview = `/dashboard${query ? `?${query}` : ''}`
  const bookings = `/dashboard?tab=bookings${query ? `&amp;${query}` : ''}`
  const active = name => tab === name ? ' aria-current="page"' : ''
  return `<div class="crm-shell">
    <aside class="crm-side" id="crm-navigation">
      <a class="crm-mobile-menu-close" href="#overview" aria-label="Close menu">✕ Close menu</a>
      <a class="crm-brand" href="/dashboard"><img src="/sms-logo.jpg" alt=""><span>SMS CRM<small>Driving School</small></span></a>
      <span class="crm-nav-label">WORKSPACE</span>
      <nav aria-label="Dashboard sections">
        <a href="${overview}#overview"${active('overview')}><span aria-hidden="true">⌂</span> Dashboard</a>
        <a href="/dashboard?tab=licences"${active('licences')}><span class="licence-nav-icon" aria-hidden="true"></span> Licence &amp; RTO</a>
        <a href="${bookings}"${active('bookings')}><span aria-hidden="true">▤</span> Driving Lessons</a>
        <a href="/dashboard?tab=vehicles${query ? `&amp;${query}` : ''}"${active('vehicles')}><span aria-hidden="true">▰</span> Vehicles</a>
        <a href="/dashboard?tab=attendance${query ? `&amp;${query}` : ''}"${active('attendance')}><span aria-hidden="true">✓</span> Attendance</a>
        <a href="/dashboard?tab=staff-attendance"${active('staff-attendance')}><span aria-hidden="true">◷</span> Attendance &amp; notifications</a>
        <a href="/dashboard?tab=students${query ? `&amp;${query}` : ''}"${active('students')}><span aria-hidden="true">♧</span> Students</a>
        <a href="/dashboard?tab=finance${query ? `&amp;${query}` : ''}"${active('finance')}><span aria-hidden="true">₹</span> Finance</a>
        <a href="/dashboard?tab=payment-reviews"${active('payment-reviews')}><span aria-hidden="true">▤</span> Payments</a>
        <a href="/dashboard?tab=payroll"${active('payroll')}><span aria-hidden="true">₹</span> Payroll</a>
        <a href="/dashboard?tab=instructors${query ? `&amp;${query}` : ''}"${active('instructors')}><span aria-hidden="true">♙</span> Instructors</a>
        <a href="/dashboard?tab=enquiries"${active('enquiries')}><span aria-hidden="true">✉</span> Enquiries</a>
        <a href="/dashboard?tab=student-keys"${active('student-keys')}><span aria-hidden="true">⚿</span> Student keys</a>
        <a href="/dashboard?tab=messages"${active('messages')}><span aria-hidden="true">✉</span> Messages</a>
        <a href="/dashboard?tab=winners"${active('winners')}><span aria-hidden="true">★</span> Today’s Winners</a>
        <a href="/dashboard?tab=reports${query ? `&amp;${query}` : ''}"${active('reports')}><span aria-hidden="true">▥</span> Reports</a>
        <a href="/dashboard?tab=branches"${active('branches')}><span aria-hidden="true">◇</span> Branches</a>
        <a href="/dashboard?tab=users"${active('users')}><span aria-hidden="true">♙</span> Users</a>
        <a href="${overview}#branches"><span aria-hidden="true">◇</span> Branch comparison</a>
      </nav>
      <div class="crm-side-footer"><a href="/">Public website ↗</a></div>
    </aside>
    <a class="crm-mobile-menu-backdrop" href="#overview" aria-label="Close menu" tabindex="-1"></a>
    <main class="crm-main" id="overview">
      <div class="crm-top"><span>WORKSPACE / ${tab === 'student-keys' ? 'STUDENT KEYS' : tab === 'bookings' ? 'DRIVING LESSONS' : tab === 'licences' ? 'LICENCE &amp; RTO' : tab.toUpperCase()}</span><div class="crm-top-actions"><span class="crm-top-user"><span class="crm-top-name">${username}</span><b>Staff</b></span><form class="crm-logout" method="post" action="/logout"><button type="submit">Log out</button></form></div></div>
      ${content}
      <footer class="crm-footer">SMS Motor Driving School · Local CRM</footer>
    </main>
    <nav class="crm-mobile-tabs" aria-label="Quick navigation">
      <a href="${overview}"${active('overview')}><span aria-hidden="true">⌂</span>Home</a>
      <a href="${bookings}"${active('bookings')}><span aria-hidden="true">▤</span>Lessons</a>
      <a href="/dashboard?tab=students${query ? `&amp;${query}` : ''}"${active('students')}><span aria-hidden="true">♧</span>Students</a>
      <a href="#crm-navigation"><span aria-hidden="true">☰</span>More</a>
    </nav>
  </div>`
}

export async function renderDashboard(filters, api, username, issue) {
  const { role, branch_id: assignedBranch } = await api('/api/auth/me/')
  if (!canAccessDashboard(role, filters)) throw Object.assign(new Error('Access restricted'), { status: 403 })
  if (role === 'reception') {
    filters = new URLSearchParams(filters)
    if (!assignedBranch) return roleDashboardMarkup(dashboardShell('<section class="crm-intro"><h1>Branch assignment required</h1><p>Ask your manager to assign your branch under Users before opening student or branch records.</p></section>', 'overview', '', username), role)
    filters.set('branch', assignedBranch)
  }
  const roleApi = (path, options) => api(path, options)
  roleApi.role = role
  let html
  if (filters.get('tab') === 'staff-attendance') {
    const data = await api('/api/staff-attendance/')
    return roleDashboardMarkup(dashboardShell(renderStaffAttendance(data, role, issue), 'staff-attendance', '', username), role)
  }
  if (role === 'reception' && filters.get('tab') === 'finance') {
    html = dashboardShell(renderReceptionFinance(await api('/api/auth/finance/'), issue, filters.get('saved')), 'finance', '', username)
  } else if (role === 'reception' && (!filters.get('tab') || filters.get('tab') === 'overview')) {
    const [students, instructors, branches, enquiries] = await Promise.all(['/api/students/', '/api/instructors/', '/api/branches/', '/api/enquiries/'].map(path => api(path)))
    const cards = [
      ['Students', students.length, 'students', 'Student enrolments', 'View students', '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>'],
      ['Instructors', instructors.length, 'instructors', 'Your training team', 'View instructors', '<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2M9 16l3 3 3-3"/>'],
      ['Branches', branches.length, 'branches', 'School locations', 'View branches', '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>'],
      ['Pending enquiries', enquiries.filter(item => item.status !== 'closed').length, 'enquiries', 'New and processing enquiries', 'Review enquiries', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>'],
    ]
    html = dashboardShell(`<section class="crm-intro reception-intro"><span class="reception-eyebrow">DAILY OPERATIONS</span><h1>Reception dashboard</h1><p>Everything you need to keep the school day moving.</p></section>
      <section class="reception-cards" aria-label="Reception overview">${cards.map(([label, total, tab, note, action, icon]) => `<a class="reception-card reception-card-${tab}" href="/dashboard?tab=${tab}">
        <div class="reception-card-top"><span class="reception-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></span><span class="reception-card-label">${label}</span></div>
        <strong class="reception-card-count">${count(total)}</strong><p>${note}</p>
        <div class="reception-card-link"><span>${action}</span><span aria-hidden="true">↗</span></div>
      </a>`).join('')}</section>`, 'overview', '', username)
  } else html = await renderDashboardContent(filters, roleApi, username, issue, role)
  if (role === 'reception') {
    html = html.replace(/<fieldset class="student-edit-section"><legend>Fees &amp; payment<\/legend>[\s\S]*?<\/fieldset>/g, '')
      .replace(/<section class="student-detail-section(?: student-payment-proofs)?"><h3>(?:Fees &amp; payment|Fee payment screenshots)<\/h3>[\s\S]*?<\/section>/g, '')
      .replace(/<div><dt>Payment status<\/dt>[\s\S]*?<\/div>/g, '')
  }
  if (role === 'reception' || role === 'instructor') {
    const data = await api('/api/staff-attendance/')
    const notice = renderStaffAttendanceNotice(data, role)
    if (notice) html = html.includes('<section') ? html.replace('<section', `${notice}<section`)
      : html.replace('<main class="crm-main" id="overview">', `<main class="crm-main" id="overview">${notice}`)
  }
  return roleDashboardMarkup(html, role)
}

async function renderDashboardContent(filters, api, username, issue, role) {
  const tab = filters.get('tab')
  if (tab === 'payment-reviews') return dashboardShell(await renderPaymentReviews(filters, api, issue), tab, '', username)
  if (tab === 'users') return dashboardShell(await renderUsers(filters, api, issue), tab, '', username)
  if (tab === 'messages') return dashboardShell(await renderMessages(filters, api, issue), tab, '', username)
  if (tab === 'winners') return dashboardShell(await renderWinners(filters, api, issue), tab, '', username)
  if (tab === 'branches') {
    return dashboardShell(await renderBranches(filters, api, issue), tab, '', username)
  }
  if (tab === 'student-keys') {
    const [students, branches] = await Promise.all([api('/api/students/'), api('/api/branches/')])
    return dashboardShell(renderStudentKeys(students, branches, filters, issue), tab, '', username)
  }
  if (tab === 'licences') {
    return dashboardShell(await renderLicenceAdmin(filters, api, issue), tab, '', username)
  }
  if (tab === 'enquiries') {
    const enquiryBranch = filters.get('branch')
    const branchQuery = enquiryBranch ? '?branch=' + encodeURIComponent(enquiryBranch) : ''
    const [enquiries, branches, students] = await Promise.all([api('/api/enquiries/' + branchQuery), api('/api/branches/'), api('/api/students/' + branchQuery)])
    return dashboardShell(renderEnquiries(enquiries, branches, tab, issue, filters, students), tab, filters.get('branch') ? 'branch=' + encodeURIComponent(filters.get('branch')) : '', username)
  }
  const branches = (await api('/api/branches/?is_active=true')).map(({ code, name, area }) => ({
    id: code, name: escapeHtml(name), label: [name, area].filter(Boolean).map(escapeHtml).join(' · '),
  }))
  const selected = branches.find(branch => branch.id === filters.get('branch'))
  if (tab === 'payroll') return dashboardShell(await renderPayroll(filters, api, branches, selected, issue), tab, '', username)
  if (tab === 'vehicles') {
    const content = await renderVehicles(filters, api, branches, selected, issue)
    const query = selected ? 'branch=' + encodeURIComponent(selected.id) : ''
    return dashboardShell(content, tab, query, username)
  }
  if (tab === 'attendance') {
    const content = await renderAttendance(filters, api, branches, selected, issue)
    const query = selected ? 'branch=' + encodeURIComponent(selected.id) : ''
    return dashboardShell(content, tab, query, username)
  }
  const period = ['1', '3', '6'].includes(filters.get('period')) ? filters.get('period') : '6'
  const rawWeek = Number(filters.get('week'))
  const week = Number.isInteger(rawWeek) && Math.abs(rawWeek) <= 520 ? rawWeek : 0
  const branchParams = new URLSearchParams(selected ? { branch: selected.id } : {})
  const query = [branchParams.toString(), period !== '6' && `period=${period}`, week && `week=${week}`].filter(Boolean).join('&amp;')
  branchParams.set('branch_active', 'true')
  if (tab === 'finance') return dashboardShell(await renderFinance(filters, api, branches, selected, issue), tab, query, username)
  if (tab === 'payments') return dashboardShell(await renderPayments(filters, api, branches, selected, issue), tab, query, username)
  if (tab === 'students') {
    const [students, dialog] = await Promise.all([
      api(`/api/students/?${branchParams}`),
      renderStudentDialog(filters, api, branches, selected, issue),
    ])
    const enquiries = await api('/api/enquiries/' + (selected ? '?branch=' + encodeURIComponent(selected.id) : ''))
    return dashboardShell(renderStudents(branches, selected, filters, students, enquiries) + dialog, tab, query, username)
  }
  if (tab === 'instructors') {
    const [instructors, dialog] = await Promise.all([
      api(`/api/instructors/?${branchParams}`),
      renderInstructorDialog(filters, api, branches, selected, issue),
    ])
    return dashboardShell(renderInstructors(branches, selected, filters, instructors) + dialog, tab, query, username)
  }
  if (tab === 'bookings') {
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
    const base = new Date(today)
    base.setUTCDate(base.getUTCDate() - (base.getUTCDay() + 6) % 7)
    const requestedDate = filters.get('date')
    const requestedDay = /^\d{4}-\d{2}-\d{2}$/.test(requestedDate ?? '') ? new Date(requestedDate) : null
    const dateWeek = requestedDay && Number.isFinite(requestedDay.getTime()) ? Math.floor((requestedDay - base) / 604800000) : week
    const attendance = filters.get('attendance')
    const scheduleParams = new URLSearchParams(branchParams)
    branchParams.set('date_from', lessonDate(base, dateWeek, 0).toISOString().slice(0, 10))
    branchParams.set('date_to', lessonDate(base, dateWeek, 6).toISOString().slice(0, 10))
    if (['present', 'absent', 'late', 'scheduled'].includes(attendance)) branchParams.set('attendance', attendance)
    const results = await Promise.allSettled([
      api(`/api/students/?${scheduleParams}`),
      api(`/api/instructors/?${scheduleParams}&status=active`),
      api(`/api/vehicles/?${scheduleParams}`),
      api(`/api/lessons/?${branchParams}`),
    ])
    const [students, instructors, vehicles, lessons] = results.map(result => result.status === 'fulfilled' && Array.isArray(result.value) ? result.value : [])
    const bookingWarning = results[3].status === 'rejected'
      ? 'The lesson schedule could not be loaded. Please reload to try again.'
      : results.slice(0, 3).some(result => result.status === 'rejected')
        ? 'Some scheduling options are temporarily unavailable. Please reload to try again.'
        : ''
    const date = requestedDay && Number.isFinite(requestedDay.getTime()) ? requestedDate : (week === 0 ? today : branchParams.get('date_from'))
    return roleDashboardMarkup(dashboardShell(renderDrivingLessons(branches, selected, base, dateWeek, period, attendance, lessons, students.filter(student => student.status !== 'completed'), instructors, vehicles.filter(vehicle => vehicle.status === 'active'), date, { ...issue, bookingWarning }, role), tab, query, username), role)
  }
  const reportContent = await renderReports(filters, api, branches, selected)
  const notifications = api.role === 'manager' && (!tab || tab === 'overview') ? await renderImportantNotifications(api) : ''
  const overviewContent = notifications ? reportContent.replace('</section>', `</section>${notifications}`) : reportContent
  return dashboardShell(overviewContent, ['reports', 'operations'].includes(tab) ? 'reports' : 'overview', query, username)
}
