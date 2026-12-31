import { escapeHtml } from './backend-api.mjs'
import { branchWhatsAppGroup } from './branch-whatsapp.mjs'
import { renderStudentLicence } from './crm-licences.mjs'
import { renderStudentFees } from './crm-student-fees.mjs'
import { lessonClock } from './lesson-times.mjs'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const formatHour = hour => `${hour % 12 || 12}:00 ${hour < 12 ? 'AM' : 'PM'}`
const localTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
const dayMs = 24 * 60 * 60 * 1000
const dateLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
export const lessonDate = (base, week, day) => new Date(base.getTime() + (week * 7 + day) * dayMs)

function lessonRow(lesson, base, week, calendarUrl, students) {
  const date = lessonDate(base, week, lesson.day)
  const selectedIds = new Set(lesson.studentIds.map(String))
  const choices = students.filter(student => String(student.branch) === String(lesson.branch.id))
  for (const [index, id] of lesson.studentIds.entries()) {
    if (!choices.some(student => String(student.id) === String(id))) choices.push({id, name: lesson.studentNames[index] ?? 'Current student', code: ''})
  }
  const params = new URLSearchParams({ tab: 'vehicles', section: 'reservations', branch: lesson.branch.id, date: date.toISOString().slice(0, 10) })
  if (!lesson.vehicle) {
    params.set('action', 'add')
    params.set('purpose', 'lesson')
    params.set('lesson', lesson.id)
  }
  return `<li><div class="lesson-date"><span>${dateLabel.formatToParts(date).find(part => part.type === 'month').value}</span><strong>${date.getUTCDate()}</strong><small>${lesson.startTime} – ${lesson.endTime}</small></div>
    <div class="lesson-info"><strong>${lesson.name}</strong><span>${lesson.duration} min · Driving lesson · ${lesson.learnerCount} learner(s)</span><small>Route: ${escapeHtml(lesson.route || 'Not set')}</small><small>${lesson.instructor} · ${lesson.branch.name}</small>
      <a href="/dashboard?${escapeHtml(params.toString())}">${lesson.vehicle ? escapeHtml(lesson.vehicle) : 'Reserve vehicle'}</a></div>
    <span class="lesson-status attendance-${lesson.attendance}">${lesson.studentMarks.filter(mark => mark.attendance !== 'scheduled').length}/${lesson.studentMarks.length} marked</span>
    <div class="lesson-student-attendance"><strong>Student attendance</strong>${lesson.studentMarks.map(mark => `<div class="lesson-student-mark"><span class="lesson-student-identity">${escapeHtml(mark.name)}${mark.course ? `<small>${escapeHtml(mark.course)} · ${escapeHtml(({road:"Road class",h:"H class",general:"General class"})[mark.class_type] || "")}</small>` : ""}<small class="availability-badge availability-${mark.availability || 'pending'}">${availabilityLabels[mark.availability] || availabilityLabels.pending}</small><small class="lesson-approval-state">${mark.attendance === 'scheduled' ? 'Not marked' : mark.attendance_approved ? (mark.attendance === 'absent' ? 'Instructor approved - no lesson deducted' : 'Instructor approved - lesson counted') : ['present', 'late', 'absent'].includes(mark.attendance) ? 'Waiting for instructor approval' : 'Absent - lesson not deducted'}</small></span>${lesson.canMark ? `<form class="lesson-mark" method="post" action="${calendarUrl}&amp;action=mark-attendance&amp;lesson=${lesson.id}">
      <input type="hidden" name="attendance_student" value="${mark.student}">
      <label class="sr-only" for="mark-lesson-${lesson.id}-${mark.student}">Attendance for ${escapeHtml(mark.name)}</label>
      <select id="mark-lesson-${lesson.id}-${mark.student}" name="attendance">${Object.entries(attendanceLabels).map(([value, label]) => `<option value="${value}"${value === mark.attendance ? ' selected' : ''}>${label}</option>`).join('')}</select>
      ${mark.courses?.length ? `<label>Course<select name="class_course"><option value="">Choose course</option>${mark.courses.map(course => `<option value="${escapeHtml(course.code)}"${mark.course === course.code || (!mark.course && mark.courses.length === 1) ? ' selected' : ''}>${escapeHtml(course.label)}</option>`).join('')}</select></label>` : ''}
      <label>Class type<select name="class_type"><option value="">Select type for car</option>${[['road','Road class'],['h','H class'],['general','General class']].map(([value,label]) => `<option value="${value}"${mark.class_type === value ? ' selected' : ''}>${label}</option>`).join('')}</select></label><button type="submit">Save attendance</button></form>` : `<span class="lesson-status attendance-${mark.attendance}">${attendanceLabels[mark.attendance]}</span>`}${lesson.canApprove && ['present', 'late', 'absent'].includes(mark.attendance) && !mark.attendance_approved ? `<form class="lesson-approval-form" method="post" action="${calendarUrl}&amp;action=approve-attendance&amp;lesson=${lesson.id}"><input type="hidden" name="approve_attendance_student" value="${mark.student}"><button type="submit">Approve attendance</button></form>` : ''}</div>`).join('')}${!lesson.canMark ? '<small>Mark each student once the lesson has started.</small>' : ''}</div>
    ${lesson.previousStudents.length ? `<p class="lesson-previous-students">Previous students: ${lesson.previousStudents.map(person => `${escapeHtml(person.name)} (${attendanceLabels[person.attendance]})`).join(', ')}</p>` : ''}
    <details class="lesson-editor"><summary><span class="lesson-editor-toggle"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m16 3 5 5-12 12H4v-5L16 3Z"/><path d="m14 5 5 5"/></svg>Edit lesson</span><svg class="lesson-editor-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
      <form class="lesson-editor-form" method="post" action="${calendarUrl}&amp;action=update-lesson&amp;lesson=${lesson.id}">
        <div class="lesson-editor-heading"><strong>Lesson details</strong><p>Add or replace students, update the route and reschedule.</p></div>
        <div class="lesson-editor-route"><label for="route-${lesson.id}">Driving route <span>Optional</span></label><input id="route-${lesson.id}" name="route" maxlength="240" value="${escapeHtml(lesson.route)}" placeholder="e.g. School to town centre"></div>
        <fieldset class="lesson-student-picker lesson-editor-students"><legend>Students in this lesson</legend><p>Select the names to include. Uncheck an unavailable or absent student and select their replacement. Attendance already recorded as Present or Late is protected.</p><div class="lesson-student-options">${choices.map(student => `<label class="lesson-student-option"><input type="checkbox" name="students" value="${student.id}"${selectedIds.has(String(student.id)) ? ' checked' : ''}><span><strong>${escapeHtml(student.name)}</strong><small>${escapeHtml(student.code)}</small></span></label>`).join('')}</div></fieldset>
        <div><label for="date-${lesson.id}">Lesson date</label><input id="date-${lesson.id}" name="date" type="date" value="${date.toISOString().slice(0, 10)}" required></div>
        <div><label for="start-${lesson.id}">Start time (IST)</label><input id="start-${lesson.id}" name="start_time" type="time" value="${lesson.startTime}" required></div>
        <div><label for="end-${lesson.id}">End time (IST)</label><input id="end-${lesson.id}" name="end_time" type="time" value="${lesson.endTime}" required></div>
        <div class="lesson-editor-actions"><span>All times are in IST</span><button type="submit">Save changes <span aria-hidden="true">&#8594;</span></button></div>
      </form>
    </details>
    ${lesson.attendance === 'scheduled' && lesson.studentMarks.every(mark => mark.attendance === 'scheduled') ? `<details class="lesson-delete"><summary>Delete scheduled lesson</summary><p>This removes the lesson for every selected student and releases its vehicle reservation.</p><form method="post" action="${calendarUrl}&amp;action=delete-lesson&amp;lesson=${lesson.id}"><button type="submit">Delete this lesson</button></form></details>` : ''}</li>`
}

const availabilityLabels = { pending: 'Availability not confirmed', available: 'Available', unavailable: 'Not available — needs another class' }

const attendanceLabels = { present: 'Present', late: 'Late', absent: 'Absent', scheduled: 'Scheduled' }

function renderStudentAttendance(total, attendance, format) {
  const { attended, late, absent, percentage, today, history } = attendance
  const days = new Map()
  const months = new Set([today.slice(0, 7)])
  for (const record of history) {
    months.add(record.date.slice(0, 7))
    const statuses = days.get(record.date) ?? []
    statuses.push(record.status)
    days.set(record.date, statuses)
  }
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const calendars = [...months].sort().reverse().map(month => {
    const date = new Date(month + '-01T00:00:00Z')
    const offset = (date.getUTCDay() + 6) % 7
    const count = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
    return `<details class="student-attendance-month"${month === today.slice(0, 7) ? ' open' : ''}>
      <summary>${monthLabel.format(date)}</summary>
      <div class="student-attendance-grid">
        ${weekdays.map(day => `<strong>${day}</strong>`).join('')}
        ${'<span aria-hidden="true"></span>'.repeat(offset)}
        ${Array.from({ length: count }, (_, index) => {
          const day = index + 1
          const key = month + '-' + String(day).padStart(2, '0')
          return `<div class="attendance-day"${key === today ? ' aria-current="date"' : ''}><time datetime="${key}">${day}</time>
            ${(days.get(key) ?? []).map(status => `<span class="lesson-status attendance-${status}">${attendanceLabels[status]}</span>`).join('')}
          </div>`
        }).join('')}
      </div>
    </details>`
  })
  const cards = [
    ['Total classes scheduled', total], ['Classes attended', attended], ['Absent classes', absent],
    ['Attendance percentage', percentage === null ? '—' : `${percentage}%`], ['Late arrivals', late],
  ]
  return `<section id="student-attendance" class="student-attendance" aria-labelledby="student-attendance-title">
    <div class="crm-intro"><h1 id="student-attendance-title">Attendance</h1><p>Late arrivals count as attended. The percentage uses marked classes.</p></div>
    <div class="crm-kpis student-kpis">
      ${cards.map(([label, value]) => `<div class="crm-card crm-kpi"><strong>${value}</strong><div>${label}</div></div>`).join('')}
    </div>
    <section class="crm-card student-attendance-panel"><h2>Attendance calendar</h2>${calendars.join('')}</section>
    <section class="crm-card student-attendance-panel"><h2>Attendance history · IST</h2>
      ${history.length ? `<ul class="lesson-list student-lesson-list">${[...history].reverse().map(record => `<li>
        <div class="lesson-info"><strong>${format.format(new Date(record.starts_at))}</strong><span>Instructor: ${escapeHtml(record.instructor)}</span></div>
        <span class="lesson-status attendance-${record.status}">${record.status === 'scheduled' && new Date(record.starts_at) < new Date() ? 'Awaiting mark' : attendanceLabels[record.status]}</span>
      </li>`).join('')}</ul>` : '<p>No classes have been scheduled yet.</p>'}
    </section>
  </section>`
}

const studentLessonDay = new Intl.DateTimeFormat('en-IN', { dateStyle: 'full', timeZone: 'Asia/Kolkata' })
const studentLessonTime = new Intl.DateTimeFormat('en-IN', { timeStyle: 'short', timeZone: 'Asia/Kolkata' })

function renderStudentLessonList(lessons, emptyMessage, isHistory = false) {
  if (!lessons.length) return `<p>${emptyMessage}</p>`
  return `<div class="student-lesson-cards">${lessons.map(lesson => {
    const status = Object.hasOwn(attendanceLabels, lesson.attendance) ? lesson.attendance : 'scheduled'
    const label = lesson.in_progress ? 'In progress'
      : (lesson.attendance_pending ?? (isHistory && status === 'scheduled')) ? 'Attendance pending'
        : ['present', 'late', 'absent'].includes(status) && !lesson.attendance_approved ? `${attendanceLabels[status]} · waiting for instructor approval` : attendanceLabels[status]
    const start = new Date(lesson.starts_at)
    const time = lesson.ends_at
      ? studentLessonTime.formatRange(start, new Date(lesson.ends_at))
      : studentLessonTime.format(start)
    return `<article class="student-lesson-card">
      <div class="lesson-info">
        <strong>${studentLessonDay.format(start)}</strong>
        <span>${time} IST</span>
        <span>${escapeHtml(lesson.branch)} · Instructor: ${escapeHtml(lesson.instructor)}</span>
        ${lesson.vehicle ? `<small>Vehicle: ${escapeHtml(lesson.vehicle)}</small>` : ''}
      </div>
      <span class="lesson-status attendance-${status}">${label}</span>
      ${lesson.route ? `<p class="student-lesson-route">Route: ${escapeHtml(lesson.route)}</p>` : ''}
      ${lesson.can_mark_attendance ? `<form method="post" action="/student-login" class="student-lesson-attendance"><input type="hidden" name="action" value="lesson-attendance"><input type="hidden" name="lesson" value="${lesson.id}"><input type="hidden" name="starts_at" value="${escapeHtml(lesson.starts_at)}">
        <label>Course and class type<select name="class_choice" required><option value="">Select class</option>${(lesson.class_courses || []).flatMap(course => (['manual', 'automatic', 'practice-manual', 'practice-auto'].includes(course.code) ? [['road','Road class'],['h','H class']] : [['general','General class']]).map(([type,label]) => `<option value="${escapeHtml(course.code)}:${type}">${escapeHtml(course.label)} · ${label}</option>`)).join('')}</select></label>
        <div class="student-availability-actions"><button name="attendance" value="present">Mark present</button><button name="attendance" value="absent" formnovalidate>Mark absent</button></div><small>Your instructor will approve your attendance.</small></form>` : ''}
      <div class="student-availability"><span class="availability-badge availability-${lesson.availability || 'pending'}">${availabilityLabels[lesson.availability] || availabilityLabels.pending}</span>
      ${lesson.can_set_availability ? `<p>Let your instructor know if you can attend.</p><form method="post" action="/student-login"><input type="hidden" name="action" value="lesson-availability"><input type="hidden" name="lesson" value="${lesson.id}"><input type="hidden" name="starts_at" value="${escapeHtml(lesson.starts_at)}"><div class="student-availability-actions"><button type="submit" name="availability" value="available"${lesson.availability === 'available' ? ' disabled' : ''}>I’m available</button><button type="submit" name="availability" value="unavailable"${lesson.availability === 'unavailable' ? ' disabled' : ''}>Not available</button></div></form>${lesson.availability === 'unavailable' ? '<small>Your instructor can arrange another class. Availability does not change your attendance or class balance.</small>' : ''}` : ''}</div>
    </article>`
  }).join('')}</div>`
}

export function drivingTestReminder(record, today) {
  const testDate = record?.dl_test_date
  if (record?.dl_result !== 'pending' || !/^\d{4}-\d{2}-\d{2}$/.test(testDate || '') || !/^\d{4}-\d{2}-\d{2}$/.test(today || '')) return null
  const days = (Date.parse(testDate + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000
  if (!Number.isFinite(days) || days < 0 || days > 3) return null
  const formatted = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(testDate + 'T00:00:00Z'))
  return {
    kind: 'test-reminder',
    title: days === 0 ? 'Driving test today' : 'Driving test reminder',
    message: `Your driving test is on ${formatted}${days === 0 ? ' (today)' : ''}. Be ready, and don’t forget to bring your Aadhaar card. All the best!`,
    link: '#student-licence',
    action: 'View test details',
  }
}

function renderStudentNotifications(profile, lessons, summary, licence, today) {
  const notices = []
  const messages = profile.messages || []
  const messageTime = value => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(value))
  const group = branchWhatsAppGroup(profile.branch_code || profile.branch)
  if (group) notices.push({ kind: 'attention', title: 'Important: join your branch WhatsApp group', message: `If you have not joined yet, join the ${group.name} branch group for class notices and important school updates.`, link: group.url, action: `Join ${group.name} WhatsApp group`, external: true })
  const upcoming = lessons.filter(lesson => lesson.can_set_availability).sort((a,b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
  for (const lesson of upcoming.slice(0, 3)) {
    const when = `${studentLessonDay.format(new Date(lesson.starts_at))}, ${studentLessonTime.format(new Date(lesson.starts_at))} IST`
    if (lesson.availability === 'unavailable') notices.push({kind:'attention',title:'Another class needed',message:`You marked yourself unavailable for ${when}. Your instructor can arrange another class.`,link:'#lessons',action:'View lesson'})
    else if (lesson.availability !== 'available') notices.push({kind:'attention',title:'Confirm your lesson availability',message:`Your lesson with ${lesson.instructor} is scheduled for ${when}. Let your instructor know if you can attend.`,link:'#lessons',action:'Confirm availability'})
  }
  if (upcoming.length && !notices.length) {
    const next = upcoming[0]
    notices.push({kind:'info',title:'Your next driving lesson',message:`${studentLessonDay.format(new Date(next.starts_at))}, ${studentLessonTime.format(new Date(next.starts_at))} IST with ${next.instructor}. Your availability is confirmed.`,link:'#lessons',action:'View schedule'})
  }
  const inProgress = lessons.find(lesson => lesson.in_progress)
  if (inProgress) notices.unshift({kind:'info',title:'Driving lesson in progress',message:`Your lesson with ${inProgress.instructor} has started.`,link:'#lessons',action:'View lesson'})
  if (summary.pending_fees != null && Number(summary.pending_fees) > 0) notices.push({kind:'attention',title:'Fee balance pending',message:`Your outstanding balance is ${new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(summary.pending_fees))}. View your fee details or submit payment proof.`,link:'#student-fees',action:'View fees'})
  const record = licence?.record ?? {}
  const reminder = drivingTestReminder(record, today)
  if (reminder) notices.unshift(reminder)
  else if (record.dl_test_date && record.dl_test_date >= today && record.dl_result === 'pending') notices.push({kind:'info',title:'Driving test scheduled',message:`Your driving test is recorded for ${studentLessonDay.format(new Date(record.dl_test_date))}. Check your Licence & RTO details.`,link:'#student-licence',action:'View test details'})
  else if (record.ll_test_date && record.ll_test_date >= today && record.ll_result === 'pending') notices.push({kind:'info',title:'Learner’s licence test scheduled',message:`Your test is recorded for ${studentLessonDay.format(new Date(record.ll_test_date))}.`,link:'#student-licence',action:'View test details'})
  if (!profile.emergency_contact_phone) notices.push({kind:'attention',title:'Add an emergency contact',message:'Keep a contact name and phone number in My Profile so the school knows whom to contact in an emergency.',link:'#student-profile',action:'Update profile'})
  const visible = notices.slice(0, 6)
  const attention = visible.filter(item => item.kind === 'attention' || item.kind === 'test-reminder').length + messages.length
  return `<section class="student-notifications crm-card" id="student-notifications" aria-labelledby="student-notifications-title">
    <div class="student-notifications-heading"><div><span class="student-notification-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></span><div><h2 id="student-notifications-title">Notifications</h2><p>Your lesson updates and reminders</p></div></div>${attention ? `<span class="student-notification-count">${attention} need attention</span>` : ''}</div>
    ${profile.message_error ? `<p class="error" role="alert">${escapeHtml(profile.message_error)}</p>` : ''}
    ${messages.length ? `<div class="student-staff-messages" tabindex="0" role="region" aria-label="Unread messages from your school"><ul class="student-notification-list">${messages.map(message => `<li class="student-notification-item student-direct-message"><span class="student-notification-dot" aria-hidden="true"></span><div><span class="student-message-label">MESSAGE FROM YOUR SCHOOL</span><h3>${escapeHtml(message.title)}</h3><p class="message-body">${escapeHtml(message.body)}</p><small>${escapeHtml(message.sender_name)} · ${messageTime(message.created_at)} IST</small><form method="post" action="/student-login"><input type="hidden" name="action" value="message-read"><input type="hidden" name="message" value="${message.id}"><button type="submit">Mark as read</button></form></div></li>`).join('')}</ul></div>` : ''}
    ${visible.length ? `<ul class="student-notification-list">${visible.map(item=>`<li class="student-notification-item notification-${item.kind}${item.external ? ' notification-whatsapp' : ''}"><span class="student-notification-dot" aria-hidden="true"></span><div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.message)}</p><a${item.external ? ' class="student-whatsapp-join"' : ''} href="${escapeHtml(item.link)}"${item.external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(item.action)}${item.external ? '' : ' <span aria-hidden="true">&#8594;</span>'}</a></div></li>`).join('')}</ul>` : messages.length ? '' : '<div class="student-notification-empty"><strong>You’re all caught up</strong><p>No current lesson reminders or actions to show. Check back after your school updates your schedule.</p></div>'}
  </section>`
}

export function renderStudentLessons(profile, { upcoming: lessons, history }, summary, profileError, saved, attendance, instructors, licence, uploadMessage) {
  const { name, phone, email = '', address = '', birth_date, branch, course } = profile
  const birthDate = birth_date
    ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(birth_date))
    : 'Not recorded'
  const firstName = name.trim().split(/\s+/)[0]
  const format = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata',
  })
  const today = [...lessons, ...history].filter(lesson => lesson.date === attendance.today)
    .sort((first, second) => Date.parse(first.starts_at) - Date.parse(second.starts_at))
  const upcoming = lessons.filter(lesson => lesson.date !== attendance.today)
  const past = history.filter(lesson => lesson.date !== attendance.today)
  const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 })
  const cards = [
    ['Total Classes', summary.total, 'Enrolled sessions'],
    ['Completed', summary.completed, 'Training sessions'],
    ['Remaining', summary.remaining, 'Upcoming sessions'],
    ['Pending Fees', summary.pending_fees === null ? 'Not set' : rupees.format(summary.pending_fees), 'Outstanding balance'],
  ]
  return `<div class="crm-shell student-dashboard">
    <aside class="crm-side">
      <a class="crm-brand" href="/"><img src="/sms-logo.jpg" alt=""><span>SMS<small>Student portal</small></span></a>
      <nav aria-label="Student dashboard">
        <a href="#student-overview">Dashboard</a>
        <a href="#student-attendance">Attendance</a>
        <a href="#student-fees">Fee</a>
        <a href="#lessons">Driving Lessons</a>
        <a href="#learner-test">Learner’s Test</a>
        <a href="#hazard-practice">Hazard Practice</a>
        <a href="#student-instructors">Instructor Details</a>
        <a href="#student-licence">Licence &amp; RTO</a>
        <a href="#student-profile">My Profile</a>
      </nav>
      <form class="crm-side-footer" method="post" action="/student-login"><button name="action" value="sign-out">Sign out</button></form>
    </aside>
    <main class="crm-main">
      <div class="crm-top"><span>STUDENT PORTAL</span><span>${escapeHtml(name)}</span></div>
      <section id="student-overview" class="crm-intro student-overview" aria-labelledby="student-overview-title">
        <h1 id="student-overview-title">Welcome, <span class="student-welcome-name">${escapeHtml(firstName)}</span></h1>
        <div class="crm-kpis student-kpis" aria-label="Class and fee summary">
          ${cards.map(([label, value, detail]) => `<div class="crm-card crm-kpi">
            <strong>${escapeHtml(value)}</strong><div>${label}</div><small>${detail}</small>
          </div>`).join('')}
        </div>
        ${renderStudentNotifications(profile, lessons, summary, licence, attendance.today)}
        <div class="crm-card student-summary">
          <h2>Driving lesson schedule</h2>
          <span class="schedule-today">${today.length} ${today.length === 1 ? 'lesson' : 'lessons'} today</span>
          ${lessons.length ? `<div class="schedule-preview-body"><div class="schedule-date"><span>${new Intl.DateTimeFormat('en-IN',{month:'short',timeZone:'Asia/Kolkata'}).format(new Date(lessons[0].starts_at))}</span><strong>${new Intl.DateTimeFormat('en-IN',{day:'2-digit',timeZone:'Asia/Kolkata'}).format(new Date(lessons[0].starts_at))}</strong></div><div class="schedule-next"><span class="schedule-eyebrow">${lessons[0].in_progress ? 'IN PROGRESS' : 'NEXT LESSON'}</span><h3>${escapeHtml(format.format(new Date(lessons[0].starts_at)))} <small>IST</small></h3><dl><div><dt>Instructor</dt><dd>${escapeHtml(lessons[0].instructor || 'To be assigned')}</dd></div><div><dt>Route</dt><dd>${escapeHtml(lessons[0].route || 'To be confirmed')}</dd></div><div><dt>Availability</dt><dd>${lessons[0].availability === 'available' ? 'Confirmed' : lessons[0].availability === 'unavailable' ? 'Unavailable' : 'Awaiting your response'}</dd></div></dl></div></div>` : '<div class="schedule-empty"><strong>Your next lesson starts here</strong><p>Your instructor will add your upcoming driving lessons. Check back for your date, time and route.</p></div>'}
          <div class="schedule-preview-footer"><span>View your schedule and let your instructor know if you can attend.</span><a href="#lessons">View driving lessons <span aria-hidden="true">&#8594;</span></a></div>
        </div>
      </section>
      <section id="lessons" class="student-lessons" aria-labelledby="student-lessons-title">
        <div class="crm-intro"><h1 id="student-lessons-title">Driving Lessons</h1><p>All times in IST</p></div>${summary.attendance_message ? `<p class="crm-card" role="status">${escapeHtml(summary.attendance_message)}</p>` : ''}${summary.availability_message ? `<p class="crm-card" role="status">${escapeHtml(summary.availability_message)}</p>` : ''}
        <div class="crm-card booking-card student-lesson-group">
          <h2>Today’s lessons</h2>
          ${renderStudentLessonList(today, 'You have no driving lessons today.', true)}
        </div>
        <div class="crm-card booking-card student-lesson-group">
          <h2>Upcoming lessons</h2>
          ${renderStudentLessonList(upcoming, 'You have no driving lessons booked after today.')}
        </div>
        <div class="crm-card booking-card student-lesson-group">
          <h2>Lesson history</h2>
          ${renderStudentLessonList(past, 'You have no lessons from previous days.', true)}
        </div>
      </section>
      ${renderStudentAttendance(summary.total, attendance, format)}
      ${renderStudentFees(summary, profile.branch)}
      <section id="learner-test" class="student-learner-test" aria-labelledby="learner-test-title">
        <div class="crm-intro"><span class="practice-eyebrow">LEARN • PRACTISE • IMPROVE</span><h1 id="learner-test-title">Learner’s Licence Practice</h1><p>Build confidence with road signs, traffic rules and safe driving questions.</p></div>
        <div class="crm-card learner-test-card" data-learner-test>
          <div class="practice-welcome"><span class="practice-emblem practice-school-logo"><img src="/sms-logo.jpg" alt="SMS Motor Driving School"></span><span class="practice-eyebrow">YOUR NEXT STEP TO THE ROAD</span><h2>Ready to test your knowledge?</h2><p>A fresh mix of questions every time you practise. Read each question and choose the best answer.</p></div>
          <div class="practice-facts"><div><strong>20</strong><span>Questions per test</span></div><div><strong>60 sec</strong><span>For each question</span></div><div><strong>Full review</strong><span>Learn from every answer</span></div></div>
          <div class="practice-topics"><span>Traffic rules</span><span>Road signs</span><span>Safe driving</span></div>
          <div class="practice-start"><button type="button" data-action="start" hidden>Start practice test <span aria-hidden="true">&#8594;</span></button><p>You can skip a question and review the correct answers at the end.</p></div>
          <noscript><p>Enable JavaScript to take the practice test.</p></noscript>
        </div>
        <script type="module" src="/learner-test.mjs"></script>
      </section>
      <section id="hazard-practice" class="student-hazard-practice" aria-labelledby="hazard-practice-title">
        <div class="crm-intro"><h1 id="hazard-practice-title">Hazard Perception Practice</h1><p>Build your awareness. Spot developing hazards before you need to react.</p></div>
        <div class="crm-card hazard-practice-card" data-hazard-practice><p>Loading practice…</p><noscript>Enable JavaScript to play the hazard videos and record your clicks.</noscript></div>
        <script type="module" src="/hazard-practice.mjs"></script>
      </section>
      ${renderStudentLicence(licence, uploadMessage)}
      <section id="student-instructors" class="student-instructors" aria-labelledby="student-instructors-title">
        <div class="crm-intro"><span class="instructor-page-eyebrow">YOUR TRAINING TEAM</span><h1 id="student-instructors-title">Instructor Details</h1><p>Meet your instructors and find their contact details for lesson queries.</p></div>
        ${instructors.length ? `<div class="student-instructor-grid">
          ${instructors.map(instructor => `<article class="crm-card student-instructor-card">
            <div class="student-instructor-cover"><span class="student-instructor-avatar" aria-hidden="true">${escapeHtml(instructor.name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase())}</span><span class="student-instructor-badge ${instructor.assigned ? 'is-assigned' : ''}">${instructor.assigned ? 'Assigned to you' : instructor.upcoming ? 'Upcoming lessons' : 'Past lessons'}</span></div>
            <div class="student-instructor-body"><span class="instructor-page-eyebrow">DRIVING INSTRUCTOR</span><h2>${escapeHtml(instructor.name)}</h2>
            <dl class="student-instructor-details">
              <div><dt>Branch</dt><dd>${escapeHtml(instructor.branch || 'Not recorded')}</dd></div>
              <div><dt>Experience</dt><dd>${Number.isInteger(instructor.experience_years) ? `${instructor.experience_years} ${instructor.experience_years === 1 ? 'year' : 'years'}` : 'Not recorded'}</dd></div>
              <div class="instructor-contact-row"><dt>Contact number</dt><dd>${instructor.mobile ? escapeHtml(instructor.mobile) : 'Not recorded'}</dd></div>
            </dl></div>
            <div class="student-instructor-footer">${instructor.mobile && /^\+?[\d\s()-]+$/.test(instructor.mobile) ? `<a class="instructor-call-button" href="tel:${escapeHtml(instructor.mobile.replace(/[^+\d]/g,''))}"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2.1Z"/></svg>Call instructor</a>` : '<span class="instructor-contact-unavailable">Contact the school for instructor details.</span>'}<a class="instructor-schedule-link" href="#lessons">View your lessons <span aria-hidden="true">&#8594;</span></a></div>
          </article>`).join('')}
        </div>` : '<div class="crm-card student-instructor-empty"><span class="student-instructor-avatar" aria-hidden="true">&#9675;</span><h2>Your instructor will appear here</h2><p>Once the school assigns an instructor or schedules your first lesson, you can view their details and contact them here.</p><a href="#lessons">View driving lessons &#8594;</a></div>'}

      </section>
      <section id="student-profile" class="student-profile${profileError ? ' student-profile-error' : ''}" aria-labelledby="student-profile-title">
        <div class="crm-intro profile-page-intro"><h1 id="student-profile-title">My Profile</h1><p>Keep your personal and contact details up to date.</p></div>
        <div class="profile-identity-card"><span class="profile-identity-avatar" aria-hidden="true">${escapeHtml(name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase())}</span><div><span class="profile-identity-eyebrow">STUDENT PROFILE</span><h2>${escapeHtml(name)}</h2><p>${escapeHtml(branch ?? 'Branch not recorded')}</p></div><span class="profile-course-badge">${escapeHtml(course ?? 'Course not recorded')}</span></div>
        ${profileError ? `<p class="error" role="alert">${escapeHtml(profileError)}</p>` : ''}
        ${saved ? '<p class="profile-save-success" role="status"><span aria-hidden="true">&#10003;</span> Your profile was updated successfully.</p>' : ''}
        <div class="profile-page-layout">
          <form class="crm-card student-profile-form" method="post" action="/student-login#student-profile">
            <input type="hidden" name="action" value="profile">
            <div class="profile-panel-heading"><h2>Personal details</h2><p>These details help the school keep in touch with you.</p></div>
            <div class="profile-input-grid">
              <div class="profile-field-wide"><label for="profile-name">Full name <span>Required</span></label><input id="profile-name" name="name" value="${escapeHtml(name)}" autocomplete="name" maxlength="120" required></div>
              <div class="profile-field-wide profile-birth-date"><label for="profile-birth-date">Date of birth <span>School record</span></label><input id="profile-birth-date" value="${escapeHtml(birthDate)}" readonly aria-describedby="profile-birth-note"><small id="profile-birth-note">Contact the school if this date needs a correction.</small></div>
              <div><label for="profile-phone">Contact number</label><input id="profile-phone" name="phone" type="tel" value="${escapeHtml(phone)}" autocomplete="tel" maxlength="32" placeholder="Your phone number"></div>
              <div><label for="profile-email">Email address</label><input id="profile-email" name="email" type="email" value="${escapeHtml(email)}" autocomplete="email" maxlength="254" placeholder="you@example.com"></div>
              <div class="profile-field-wide"><label for="profile-address">Home address</label><textarea id="profile-address" name="address" autocomplete="street-address" rows="4" maxlength="500" placeholder="House name, street, area and PIN code">${escapeHtml(address)}</textarea></div>
            </div>
            <fieldset class="profile-contact-section"><legend>Emergency contact</legend><p>Who should the school contact in an emergency?</p><div class="profile-input-grid">
              <div><label for="profile-emergency-name">Contact name</label><input id="profile-emergency-name" name="emergency_contact_name" value="${escapeHtml(profile.emergency_contact_name ?? '')}" maxlength="120" placeholder="Full name"></div>
              <div><label for="profile-emergency-phone">Contact number</label><input id="profile-emergency-phone" name="emergency_contact_phone" type="tel" value="${escapeHtml(profile.emergency_contact_phone ?? '')}" maxlength="32" placeholder="Emergency phone number"></div>
              <div class="profile-field-wide"><label for="profile-emergency-relationship">Relationship</label><input id="profile-emergency-relationship" name="emergency_contact_relationship" value="${escapeHtml(profile.emergency_contact_relationship ?? '')}" maxlength="60" placeholder="e.g. Parent, spouse or sibling"></div>
            </div></fieldset>
            <fieldset class="profile-contact-section"><legend>Guardian / family contact</legend><p>An additional family contact for your student record.</p><div class="profile-input-grid">
              <div><label for="profile-guardian-name">Guardian / contact name</label><input id="profile-guardian-name" name="guardian_name" value="${escapeHtml(profile.guardian_name ?? '')}" maxlength="120" placeholder="Full name"></div>
              <div><label for="profile-guardian-phone">Contact number</label><input id="profile-guardian-phone" name="guardian_phone" type="tel" value="${escapeHtml(profile.guardian_phone ?? '')}" maxlength="32" placeholder="Family contact number"></div>
            </div></fieldset>
            <div class="profile-form-footer"><span>Your changes will be saved to your student record.</span><button type="submit">Save changes <span aria-hidden="true">&#8594;</span></button></div>
          </form>
          <aside class="crm-card profile-enrolment-card" aria-labelledby="profile-enrolment-title">
            <div class="profile-panel-heading"><h2 id="profile-enrolment-title">Your enrolment</h2><p>Details maintained by your driving school.</p></div>
            <dl class="profile-enrolment-details">
              <div><dt>Student ID</dt><dd>${escapeHtml(profile.student_code ?? 'Not recorded')}</dd></div>
              <div><dt>Joining date</dt><dd>${profile.enrolled_on ? dateLabel.format(new Date(profile.enrolled_on)) + ', ' + new Date(profile.enrolled_on).getUTCFullYear() : 'Not recorded'}</dd></div>
              <div><dt>Training status</dt><dd><span class="profile-course-badge">${escapeHtml(profile.training_status ?? 'Not recorded')}</span></dd></div>
              <div><dt>Branch</dt><dd>${escapeHtml(branch ?? 'Not recorded')}</dd></div>
              <div><dt>Course</dt><dd>${escapeHtml(course ?? 'Not recorded')}</dd></div>
              <div><dt>Assigned instructor</dt><dd>${escapeHtml(profile.assigned_instructor ?? 'Not assigned')}</dd></div>
              <div><dt>Total classes planned</dt><dd>${profile.planned_classes == null ? 'Not set' : Number(profile.planned_classes)}</dd></div>
            </dl>
            <div class="profile-help-note"><strong>Need a correction?</strong><p>Contact your driving school to update your date of birth, branch or course.</p></div>
          </aside>
        </div>
      </section>
    </main>
  </div>`
}

function lessonCalendar(lessons, base, week) {
  const slots = new Map()
  for (const lesson of lessons) {
    const slot = lesson.day * 24 + lesson.hour
    if (!slots.has(slot)) slots.set(slot, [])
    slots.get(slot).push(lesson)
  }
  const hours = [...new Set([8, 9, 10, 11, 12, 13, 14, 15, 16, ...lessons.map(lesson => lesson.hour)])].sort((a, b) => a - b)
  return `<div class="booking-scroll" tabindex="0" aria-label="Scrollable weekly lesson calendar">
    <table class="booking-grid" aria-label="Weekly lesson calendar">
      <thead><tr><th scope="col">Time</th>${weekdays.map((day, index) => `<th scope="col">${day}<small>${dateLabel.format(lessonDate(base, week, index))}</small></th>`).join('')}</tr></thead>
      <tbody>${hours.map(hour => `<tr><th scope="row">${formatHour(hour)}</th>${weekdays.map((_, day) => {
        const entries = slots.get(day * 24 + hour) ?? []
        const today = week === 0 && day === 0 ? ' class="booking-today"' : ''
        return `<td${today}>${entries.map(lesson => `<div class="booking-event attendance-${lesson.attendance}" title="${lesson.name} · ${lesson.branch.name} · ${formatHour(hour)}"><strong>${lesson.name}</strong><small>${formatHour(hour)} · ${lesson.duration} min</small><small>${escapeHtml(lesson.route || 'Route not set')} · ${lesson.learnerCount} learner(s)</small><small>${lesson.attendanceText}</small></div>`).join('')}</td>`
      }).join('')}</tr>`).join('')}</tbody>
    </table>
  </div>`
}

export function renderDrivingLessons(branches, selected, base, week, period, attendance, records, students, instructors, vehicles, date, issue, role = 'manager') {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const formDate = issue?.values?.date ?? date
  const activeAttendance = Object.hasOwn(attendanceLabels, attendance) ? attendance : ''
  const url = (branch, offset, status = activeAttendance) => `/dashboard?tab=bookings&amp;week=${offset}${branch ? `&amp;branch=${branch.id}` : ''}${period !== '6' ? `&amp;period=${period}` : ''}${status ? `&amp;attendance=${status}` : ''}`
  const lessons = records.map(record => {
    const parts = Object.fromEntries(localTime.formatToParts(new Date(record.starts_at)).map(({ type, value }) => [type, value]))
    const date = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day))
    return {
      branch: branches.find(branch => String(branch.id) === String(record.branch)) ?? {
        id: record.branch ?? '',
        name: escapeHtml(record.branch || 'Unknown branch'),
      },
      id: record.id,
      studentIds: record.students?.length ? record.students : [record.student],
      studentNames: record.student_names ?? [record.student_name],
      previousStudents: record.previous_students ?? [],
      studentMarks: record.student_attendance?.length ? record.student_attendance : [{ student: record.student, name: record.student_name, attendance: record.attendance }],
      vehicle: record.vehicle_registration,
      route: record.route ?? '',
      learnerCount: record.learner_count ?? 1,
      day: (date - lessonDate(base, week, 0).getTime()) / dayMs,
      hour: Number(parts.hour),
      startTime: lessonClock(Number(parts.hour) * 60 + Number(parts.minute)),
      endTime: lessonClock(Number(parts.hour) * 60 + Number(parts.minute) + (record.duration_minutes ?? 60)),
      name: escapeHtml(record.student_name),
      instructor: escapeHtml(record.instructor_name),
      duration: record.duration_minutes,
      attendance: record.student_attendance?.length && record.student_attendance.every(mark => mark.attendance === record.student_attendance[0].attendance) ? record.student_attendance[0].attendance : record.attendance,
      attendanceText: record.student_attendance?.length ? `${record.student_attendance.filter(mark => mark.attendance !== 'scheduled').length}/${record.student_attendance.length} students marked` : attendanceLabels[record.attendance],
      canMark: role === 'manager' && new Date(record.starts_at) <= new Date(),
      canApprove: role === 'instructor' && record.can_approve === true && new Date(record.starts_at) <= new Date(),
    }
  })
  const editableStudents = students
  // Only offer names and vehicles from the branch chosen for this booking.
  students = selected ? students.filter(person => String(person.branch) === String(selected.id)) : []
  instructors = selected ? instructors.filter(person => String(person.branch) === String(selected.id)) : []
  vehicles = selected ? vehicles.filter(vehicle => String(vehicle.branch) === String(selected.id)) : []
  const selectedStudents = issue?.values?.students ?? []
  const branchLabel = selected?.label ?? 'All branches'

  return `${issue?.bookingWarning ? `<p class="error" role="status">${escapeHtml(issue.bookingWarning)}</p>` : ''}<section class="booking-heading">
    <div><h1>Driving Lessons</h1><p>Weekly lesson schedule</p></div>
    <details class="branch-switch"><summary><span>Branch</span><strong>${branchLabel}</strong></summary>
      <nav aria-label="Switch branch">${[undefined, ...branches].map(branch => `<a href="${url(branch, week)}"${branch === selected ? ' aria-current="true"' : ''}>${branch?.label ?? 'All branches'}</a>`).join('')}</nav>
    </details>
  </section>
    <details class="crm-card lesson-scheduler"${issue?.lesson || selected ? ' open' : ''}>
      <summary>Schedule a lesson</summary>
      ${issue?.lesson ? `<p class="error" role="alert">${escapeHtml(issue.lesson)}</p>` : ''}
      <form class="lesson-branch-picker" method="get" action="/dashboard">
        <input type="hidden" name="tab" value="bookings"><input type="hidden" name="week" value="${week}">
        <div><label for="schedule-branch">1. Choose branch</label><select id="schedule-branch" name="branch" required><option value="">Select a branch</option>${branches.map(branch => `<option value="${escapeHtml(branch.id)}"${branch === selected ? ' selected' : ''}>${escapeHtml(branch.label ?? branch.name)}</option>`).join('')}</select></div>
        <button type="submit">Load students</button>
      </form>
      ${selected && students.length && instructors.length ? `<form class="crm-filters" method="post" action="${url(selected, week)}&amp;action=schedule">
        <input type="hidden" name="branch_id" value="${escapeHtml(selected?.id ?? '')}">
        <fieldset class="lesson-student-picker"><legend>2. Select students</legend><p>Choose everyone joining this lesson. The learner count is set from your selection.</p><div class="lesson-student-options">${students.map(student => `<label class="lesson-student-option"><input type="checkbox" name="students" value="${student.id}"${selectedStudents.includes(String(student.id)) ? ' checked' : ''}><span><strong>${escapeHtml(student.name)}</strong><small>${escapeHtml(student.code)}</small></span></label>`).join('')}</div></fieldset>
        <div><label for="lesson-instructor">Instructor</label><select id="lesson-instructor" name="instructor" required><option value="">Choose instructor</option>${instructors.map(instructor => `<option value="${instructor.id}"${String(instructor.id) === issue?.values?.instructor ? ' selected' : ''}>${escapeHtml(instructor.name)} · ${escapeHtml(instructor.code)}</option>`).join('')}</select></div>
        <div><label for="lesson-vehicle">Vehicle (optional)</label><select id="lesson-vehicle" name="vehicle">
          <option value="">Assign later</option>
          ${vehicles.map(vehicle => `<option value="${vehicle.id}"${String(vehicle.id) === issue?.values?.vehicle ? ' selected' : ''}>${escapeHtml(vehicle.registration)} · ${escapeHtml(vehicle.name)} · ${escapeHtml(vehicle.branch_name)}</option>`).join('')}
        </select></div>
        <div><label for="lesson-route">Route (optional)</label><input id="lesson-route" name="route" maxlength="240" value="${escapeHtml(issue?.values?.route ?? '')}" placeholder="e.g. School to Town centre"></div>
        <div><label for="lesson-day">Lesson date</label><input type="date" id="lesson-day" name="date" min="${today}" value="${escapeHtml(formDate < today ? today : formDate)}" required></div>
        <div><label for="lesson-start">Start time (IST)</label><input type="time" id="lesson-start" name="start_time" value="${escapeHtml(issue?.values?.start_time ?? '09:00')}" required></div>
        <div><label for="lesson-end">End time (IST)</label><input type="time" id="lesson-end" name="end_time" value="${escapeHtml(issue?.values?.end_time ?? '10:00')}" required></div>
        <button type="submit">Schedule lesson</button>
      </form>` : selected ? '<p>Add a student and an active instructor in this branch to schedule a lesson.</p>' : '<p class="lesson-branch-hint">Choose a branch and load its students to continue.</p>'}
    </details>
    <div class="booking-toolbar"><div>
        <a href="${url(selected, 0)}">Snapshot week</a>
        ${week > -520 ? `<a href="${url(selected, week - 1)}" aria-label="Previous week">‹</a>` : ''}
        ${week < 520 ? `<a href="${url(selected, week + 1)}" aria-label="Next week">›</a>` : ''}
      </div><strong>${dateLabel.format(lessonDate(base, week, 0))} – ${dateLabel.format(lessonDate(base, week, 6))}, ${lessonDate(base, week, 6).getUTCFullYear()}</strong></div>
    <div class="booking-layout">
      <section class="crm-card booking-card" aria-labelledby="calendar-title">
        <h2 id="calendar-title">Weekly calendar</h2>
        <nav class="attendance-legend" aria-label="Filter lessons by attendance">${[['', 'All'], ...Object.entries(attendanceLabels)].map(([status, label]) => `<a class="lesson-status attendance-${status || 'all'}" href="${url(selected, week, status)}"${status === activeAttendance ? ' aria-current="true"' : ''}>${label}</a>`).join('')}</nav>
        ${lessonCalendar(lessons, base, week)}
      </section>
      <section class="crm-card booking-card" id="lessons" aria-labelledby="lessons-title">
        <h2 id="lessons-title">Lesson list</h2>
        ${issue?.attendanceMark ? `<p class="error" role="alert">${escapeHtml(issue.attendanceMark)}</p>` : ''}
        ${lessons.length ? `<ul class="lesson-list">${lessons.map(lesson => lessonRow(lesson, base, week, url(selected, week), editableStudents)).join('')}</ul>` : '<p>No lessons match the selected filters.</p>'}
      </section>
    </div>`
}
