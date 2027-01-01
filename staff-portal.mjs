import { randomBytes } from 'node:crypto'
import { sealSession, openSession, validateSessionConfiguration } from './staff-session.mjs'
import { backendApi, backendFetch, escapeHtml, isAllowedOrigin } from './backend-api.mjs'
import { dashboardStyles, renderDashboard } from './crm-dashboard.mjs'
import { renderStudentLessons } from './crm-calendar.mjs'
import { answerQuestion, renderAssistantConversation, renderAssistantWidget } from './crm-assistant.mjs'
import { attendanceFilters, attendanceUrl, trainingPlanFields, classHistoryCsv } from './crm-attendance.mjs'
import { readVehicleFields, vehicleAction, vehicleListUrl, vehiclePayload } from './crm-vehicles.mjs'
import { instructorAction, instructorListUrl, readInstructorFields } from './crm-instructors.mjs'
import { readStudentFields, studentAction, studentListUrl } from './crm-students.mjs'
import { branchAction, branchListUrl, readBranchFields } from './crm-branches.mjs'
import { canAccessDashboard } from './staff-roles.mjs'
import { userAction, userListUrl, readUserFields } from './crm-users.mjs'
import { winnerAction } from './crm-winners.mjs'
import { lessonTimeFields } from './lesson-times.mjs'
import { pendingPaymentCount } from './crm-payment-reviews.mjs'

const sessionLifetime = 8 * 60 * 60
const sessionCookie = 'sms_staff'
const sessions = new Map()

function page(title, content, isDashboard = false, isLogin = false) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} | SMS Motor Driving School</title>
  <link rel="icon" type="image/png" sizes="32x32" href="/dricub-assets/sms-favicon-32.png?v=2">
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #f8f5f5; color: #18181e; font: 1rem/1.55 Arial, sans-serif; }
    a { color: #a3152b; text-underline-offset: .2em; }
    .access-whatsapp-link { display: inline-flex; padding: .8rem 1rem; border-radius: .4rem; background: #166534; color: white; font-weight: 700; text-decoration: none; }
    .access-whatsapp-link:hover { background: #14532d; }
    :focus-visible { outline: 3px solid #a3152b; outline-offset: 4px; }
    header { background: #08244e; color: white; padding: 1rem max(1.25rem, calc((100% - 68rem) / 2)); }
    header a { color: white; display: inline-flex; align-items: center; gap: .75rem; text-decoration: none; font-weight: 700; }
    header img { width: 48px; height: 38px; object-fit: contain; border-radius: 4px; background: white; }
    main { width: min(68rem, calc(100% - 2.5rem)); margin: clamp(2rem, 7vw, 5rem) auto; }
    .panel { padding: clamp(1.25rem, 4vw, 2rem); background: white; border: 1px solid #eadfe1; border-radius: .65rem; }
    .label { font-size: .78rem; text-transform: uppercase; letter-spacing: .14em; color: #a3152b; font-weight: 700; }
    h1 { line-height: 1.1; font-size: clamp(2rem, 5vw, 3rem); margin: .4rem 0; }
    h2 { margin-top: 0; font-size: 1.2rem; }
    p { color: #57535a; }
    label { display: block; font-weight: 700; margin: 1rem 0 .3rem; }
    input, textarea { width: 100%; padding: .7rem; font: inherit; border: 1px solid #81777c; border-radius: .3rem; }
    button { background: #a3152b; color: white; border: 0; border-radius: .35rem; padding: .75rem 1rem; font: inherit; font-weight: 700; cursor: pointer; }
    button:hover { background: #821023; }
    .error { color: #941327; background: #fff0f2; padding: .75rem; border-radius: .35rem; }
    .heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 1rem; }
    .form14-page { max-width: 58rem; margin-block: 1.5rem; color: #111; background: #fff; border-color: #b9b9b9; font-family: Arial, sans-serif; }
    .form14-school-header { display: grid; grid-template-columns: 9rem 1fr; align-items: center; gap: 1rem; text-align: center; }
    .form14-school-header img { width: 8.5rem; height: 6rem; object-fit: contain; }
    .form14-school-name { margin: 0; font-size: clamp(1.15rem, 3vw, 1.65rem); font-weight: 700; }
    .form14-school-subtitle { margin: .15rem 0; color: #111; font-size: clamp(.75rem, 2vw, 1.05rem); font-weight: 700; }
    .form14-heading { margin: .5rem 0 0; text-align: center; }
    .form14-heading h1 { margin: .25rem 0; font-size: 1.55rem; }
    .form14-heading p, .form14-description { margin: .2rem 0; color: #111; font-weight: 700; }
    .form14-description { margin-top: .9rem; text-align: center; font-size: .9rem; }
    .form14-register { display: grid; grid-template-columns: minmax(0, 1fr) 7.5rem; gap: .8rem; margin-top: .8rem; align-items: start; }
    .form14-year { margin: 0 0 .6rem; }
    .form14-top-fields > div { min-height: 2.15rem; }
    .form14-photo-box { height: 8rem; border: 1px solid #111; }
    .form14-table { width: 100%; border-collapse: collapse; margin-top: .25rem; }
    .form14-table th, .form14-table td { border: 1px solid #111; padding: .48rem .65rem; text-align: left; vertical-align: middle; overflow-wrap: anywhere; font-size: .92rem; font-weight: 400; }
    .form14-table th { width: 52%; background: #fff; }
    .form14-empty { color: #7b8490; font-style: italic; }
    .form14-signature { display: block; min-height: 2.5rem; color: #7b8490; font-style: italic; }
    .form14-note { padding: .6rem .7rem; background: #f5f5f5; color: #222; }
    .form14-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .8rem 1.2rem; margin-top: 1.25rem; }
    .form14-download { display: inline-block; padding: .75rem 1rem; border-radius: .35rem; background: #a3152b; color: #fff; font-weight: 700; text-decoration: none; }
    .form14-download:hover { background: #821023; }
    @media (max-width: 540px) { .form14-school-header { grid-template-columns: 5rem 1fr; gap: .35rem; } .form14-school-header img { width: 4.8rem; height: 4rem; } .form14-register { grid-template-columns: minmax(0, 1fr) 5.5rem; } .form14-table th, .form14-table td { padding: .38rem; font-size: .82rem; } }
    @media print { @page { size: A4; margin: 10mm; } body { background: #fff; } .form14-page { width: 100%; max-width: none; margin: 0; padding: 0; border: 0; box-shadow: none; } .form14-actions { display: none; } .form14-table th, .form14-table td { border-color: #000; } }
    ul { padding-left: 1.25rem; margin-bottom: 0; }
    li + li { margin-top: .4rem; }
    .password-field { position: relative; display: block; }
    .password-field input { padding-right: 3.4rem; }
    .password-field .password-toggle { position: absolute; top: 50%; right: .4rem; transform: translateY(-50%); display: grid; place-items: center; width: 2.5rem; height: 2.5rem; min-height: 0; margin: 0; padding: .5rem; border: 0; border-radius: .4rem; background: transparent; color: #46546a; box-shadow: none; }
    .password-field .password-toggle:hover { background: #e5eaf1; color: #172c4b; }
    .password-toggle svg { width: 1.3rem; height: 1.3rem; }
    ${isDashboard ? dashboardStyles : ''}
    ${isLogin ? loginStyles : ''}
  </style>
</head>
<body>
  ${isDashboard || isLogin ? '' : '<header><a href="/"><img src="/sms-logo.jpg" alt=""> SMS Motor Driving School</a></header>'}
  ${content}
  ${/type="password"/.test(content) ? '<script type="module" src="/password-visibility.mjs"></script>' : ''}
</body>
</html>`
}

function renderForm14Preview(row) {
  const record = row.record
  const formDate = value => value ? escapeHtml(String(value).slice(0, 10).split('-').reverse().join('/')) : '<span class="form14-empty">Not recorded</span>'
  const value = item => item ? escapeHtml(item) : '<span class="form14-empty">Not recorded</span>'
  const ll = [record.ll_number, record.ll_expiry_date ? String(record.ll_expiry_date).slice(0, 10).split('-').reverse().join('/') : ''].filter(Boolean).join(' · ')
  const testPassed = record.dl_result === 'passed' ? record.dl_test_date : ''
  const drivingLicence = [record.dl_number, record.dl_issue_date ? String(record.dl_issue_date).slice(0, 10).split('-').reverse().join('/') : '', record.office].filter(Boolean).join(' · ')
  const fields = [
    ['3. Son / Wife / Daughter of', value(record.form14_parent_name || row.guardian_name)],
    ['4. Address:<br>(a) Permanent address', value(row.address)], ['5. Date of Birth', formDate(row.birth_date)],
    ['6. Class of vehicles for which training imparted', value(row.course_label)],
    ['7. Date of Enrolment', formDate(record.admission_date || row.enrolled_on)],
    ['8. Learner’s licence number &amp; date of its expiry', value(ll)],
    ['9. Date of Completion of the course', formDate(record.practice_completed_on)],
    ['10. Date of passing the test of competence to drive', formDate(testPassed)],
    ['11. Driving Licence number and date of issue and the licensing authority which issued the licence', value(drivingLicence)],
    ['12. Remarks', value(record.remarks)],
    ['13. Signature of the licence holder / instructor', '<span class="form14-signature"></span>'],
  ]
  return `<main class="panel form14-page">
    <div class="form14-school-header"><img src="/sms-logo.jpg" alt="SMS Motor Driving School logo"><div>
      <p class="form14-school-name">SMS DRIVING SCHOOL</p><p class="form14-school-subtitle">RECOGNISED BY GOVERNMENT</p>
      <p class="form14-school-subtitle">VANCHIYOOR-PATTOOR ROAD, TRIVANDRUM - 695035</p><p class="form14-school-subtitle">PH: 9846024345, 9495564345</p>
    </div></div>
    <div class="form14-heading"><h1>FORM 14</h1><p>1[See rule 27 (a)]</p></div>
    <p class="form14-description">REGISTER SHOWING THE ENROLMENT OF TRAINEE(S) IN THE DRIVING SCHOOL ESTABLISHMENTS.</p>
    <div class="form14-register"><div><p class="form14-year">Register for the year ${escapeHtml(String(row.enrolled_on || '').slice(0, 4) || '....................')}</p>
      <div class="form14-top-fields"><div>1. Enrolment Number: ${value(row.code)}</div><div>2. Name of the trainee with his / her photograph: ${value(row.name)}</div></div>
    </div><div class="form14-photo-box" aria-label="Student photograph area"></div></div>
    <table class="form14-table"><tbody>${fields.map(([name, item]) => `<tr><th scope="row">${name}</th><td>${item}</td></tr>`).join('')}</tbody></table>
    <p class="form14-note">Add the trainee photograph in the outlined box and complete the signatures on the printed copy.</p>
    <div class="form14-actions"><a class="form14-download" href="/licence-form14/${row.id}/download">Download Form 14 PDF</a><a href="/dashboard?tab=licences&amp;student=${row.id}">Edit student licence details</a><a href="/dashboard?tab=licences">Back to Licence &amp; RTO</a></div>
  </main>`
}

const loginStyles = `
  body { --login-accent: rgb(189, 24, 48); display: grid; place-items: center; min-height: 100svh; background: #f2f4f7; }
  .login {
    display: grid; grid-template-columns: 1.08fr 1fr;
    width: min(66rem, calc(100% - 2rem)); margin: 1.5rem auto;
    padding: clamp(1rem, 4vw, 3rem); background: white; border-radius: 2rem;
    box-shadow: 0 2rem 5rem rgba(29, 39, 56, .16);
  }
  .login-intro {
    display: flex; flex-direction: column; min-height: 32rem; overflow: hidden;
    position: relative; isolation: isolate; padding: clamp(1.5rem, 4vw, 3rem);
    border-radius: 1.75rem; background: var(--login-accent); color: #fff;
  }
  .login-intro img {
    position: absolute; inset: auto 0 0; z-index: -2; width: 100%; height: 60%; object-fit: cover;
  }
  .login-intro::after {
    content: ''; position: absolute; inset: 0; z-index: -1;
    background: linear-gradient(175deg, var(--login-accent) 38%, rgb(189 24 48 / 65%) 66%, transparent 86%);
  }
  .login-intro h2 { font-size: clamp(1.85rem, 3.7vw, 3rem); line-height: 1.08; letter-spacing: -.04em; margin: 0; }
  .login-intro p { color: inherit; max-width: 21rem; margin: .8rem 0 0; }
  .login-form { align-self: center; width: min(100%, 24rem); justify-self: center; padding: 1.5rem clamp(.75rem, 2vw, 1.5rem); }
  .login-brand { display: flex; gap: .65rem; align-items: center; justify-content: center; font-size: .9rem; font-weight: 700; }
  .login-brand img { width: 3rem; height: 2.5rem; object-fit: contain; }
  .login-form h1 { text-align: center; font-size: clamp(1.9rem, 3vw, 2.6rem); letter-spacing: -.04em; margin: 1.2rem 0 .4rem; }
  .login-subtitle, .login-home, .login-register { text-align: center; font-size: .9rem; margin: 0; }
  .login-register { margin-bottom: .75rem; }
  .login-register a { font-weight: 700; text-decoration: underline; }
  .login-form form { margin: 1.5rem 0; }
  .login-form label { font-size: .875rem; }
  .login-form input { background: #f3f4f6; border: 1px solid #d9dce2; border-radius: .7rem; padding: .85rem 1rem; }
  .login-form button { width: 100%; margin-top: 1.35rem; border-radius: .7rem; background: var(--login-accent); color: #fff; }
  .login-form button:hover { background: #a3152b; }
  @media (max-width: 680px) {
    body { display: block; background: #f4f6fa; }
    .login { grid-template-columns: minmax(0, 1fr); width: 100%; min-height: 100svh; margin: 0; padding: 0 0 env(safe-area-inset-bottom); border-radius: 0; background: transparent; box-shadow: none; align-content: start; }
    .login-intro { min-height: 11rem; padding: calc(2rem + env(safe-area-inset-top)) 1.5rem 2.5rem; border-radius: 0 0 2rem 2rem; }
    .login-intro img { height: 100%; width: 45%; left: auto; opacity: .5; }
    .login-intro::after { background: linear-gradient(90deg, var(--login-accent) 45%, rgb(189 24 48 / 80%) 75%, rgb(189 24 48 / 30%)); }
    .login-intro h2 { max-width: 85%; font-size: 1.9rem; }
    .login-intro p { max-width: 78%; font-size: .85rem; }
    .login-form { position: relative; width: min( calc(100% - 2rem), 27rem); margin: -1.4rem auto 1.5rem; padding: 1.75rem 1.25rem; border: 1px solid #e6e9ef; border-radius: 1.5rem; background: #fff; box-shadow: 0 .5rem 2rem #202b4210; }
    .login-brand { font-size: .8rem; }
    .login-brand img { width: 2.5rem; height: 2.5rem; border-radius: .65rem; }
    .login-form h1 { font-size: 1.9rem; margin-top: 1.3rem; }
    .login-subtitle { color: #70798b; font-size: .85rem; }
    .login-form label { font-size: .75rem; color: #50596c; margin-top: 1.2rem; }
    .login-form input { min-height: 54px; font-size: 16px; border-color: #e3e7ef; border-radius: .85rem; background: #f8f9fc; }
    .login-form button { min-height: 54px; border-radius: .85rem; box-shadow: 0 .35rem .8rem #bd183025; }
    .login-register { padding: .75rem; margin-bottom: .6rem; border: 1px solid #edf0f5; border-radius: .8rem; font-size: .8rem; }
    .login-register a, .login-home a { display: inline-block; padding-block: .4rem; }
    .login-home { margin-top: .75rem; font-size: .8rem; }
  }
`

function signIn(error = '') {
  return page('Staff sign in', `<main class="login">
    <section class="login-intro" aria-labelledby="portal-title">
      <h2 id="portal-title">Manage your<br>driving school.</h2>
      <p>Students, lessons, and vehicles in one dashboard.</p>
      <img src="/about-driving.webp" alt="">
    </section>
    <section class="login-form" aria-labelledby="sign-in-title">
    <div class="login-brand"><img src="/sms-logo.jpg" alt=""> SMS Motor Driving School</div>
    <h1 id="sign-in-title">Welcome back</h1>
    <p class="login-subtitle">Sign in with your staff account.</p>
    ${error ? `<p class="error" role="alert">${error}</p>` : ''}
    <form method="post" action="/login">
      <label for="username">Username</label>
      <input id="username" name="username" autocomplete="username" required maxlength="150">
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required>
      <button type="submit">Sign in</button>
    </form>
    <p class="login-register">Already enrolled? <a href="/student-login">Student login</a></p>
    <p class="login-register">New to the driving school? <a href="/register">Register here</a></p>
    <p class="login-home"><a href="/">Back to the website</a></p>
    </section>
  </main>`, false, true)
}

function sendPage(response, status, html) {
  const widget = html.includes('src="/assistant-widget.mjs"')
  const hazardPractice = html.includes('src="/hazard-practice.mjs"')
  const scripts = hazardPractice ? "script-src 'self' https://www.youtube.com https://s.ytimg.com; " : "script-src 'self'; "
  const connections = widget ? "connect-src 'self'; " : ''
  response.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; " + scripts + connections + (hazardPractice ? "media-src 'self'; frame-src https://www.youtube-nocookie.com; " : '') + "form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  }).end(html)
}

function redirect(response, location, cookie) {
  if (cookie) response.setHeader('Set-Cookie', cookie)
  response.writeHead(303, { Location: location }).end()
}

function cookie(token, age) {
  return `${sessionCookie}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${process.env.VERCEL || process.env.SMS_PUBLIC_ORIGIN?.startsWith('https:') ? '; Secure' : ''}`
}

function studentAccessWhatsApp({ phone, access_code }) {
  const number = String(phone ?? '').trim().replace(/[\s().-]/g, '').replace(/^00(?=[1-9])/, '+')
  let recipient
  if (/^\+[1-9]\d{7,14}$/.test(number)) recipient = number.slice(1)
  else if (/^91[6-9]\d{9}$/.test(number)) recipient = number
  else if (/^0?[6-9]\d{9}$/.test(number)) recipient = '91' + number.slice(-10)
  else return null
  const loginUrl = new URL('/student-login', process.env.SMS_PUBLIC_ORIGIN || 'https://www.smsdrivingschools.com').href
  const message = `SMS Motor Driving School: Your private student access code is ${access_code}. Sign in at ${loginUrl} using your full name, date of birth and this code. Please keep this code private.`
  return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`
}

async function sendLicenceDownload(response, path, token) {
  const download = await backendFetch(path, { headers: { Authorization: `Token ${token}` } }, 30_000)
  if (!download.ok) {
    response.writeHead(download.status).end()
    return
  }
  const content = Buffer.from(await download.arrayBuffer())
  response.writeHead(200, {
    'Content-Type': download.headers.get('content-type'),
    'Content-Disposition': download.headers.get('content-disposition') || 'attachment',
    'X-Content-Type-Options': 'nosniff',
  }).end(content)
}

export async function handlePortal(pathname, request, response) {
  const billId = pathname.match(/^\/vehicle-bills\/([1-9][0-9]{0,17})\/?$/)?.[1]
  const reportId = pathname.match(/^\/assistant-reports\/([a-f0-9]{32})\/?$/)?.[1]
  const licenceDocument = pathname.match(/^\/licence-documents\/([1-9]\d{0,17})\/(ll|dl|supporting|student)$/)
  const licenceForm14 = pathname.match(/^\/licence-form14\/([1-9]\d{0,17})$/)
  const licenceForm14Pdf = pathname.match(/^\/licence-form14\/([1-9]\d{0,17})\/download$/)
  const licenceExport = pathname.match(/^\/licence-export\.(xlsx|pdf)$/)
  const feeProofId = pathname.match(/^\/fee-proofs\/([1-9]\d{0,17})$/)?.[1]
  const winnerPhotoId = pathname.match(/^\/winner-photos\/([1-9]\d{0,17})$/)?.[1]
  if (!billId && !reportId && !licenceDocument && !licenceForm14 && !licenceForm14Pdf && !licenceExport && !feeProofId && !winnerPhotoId && !['/login', '/student-login', '/dashboard', '/logout', '/payment-notifications'].includes(pathname)) return false
  response.setHeader('Cache-Control', 'no-store')

  if (pathname === '/student-login') {
    if (!['GET', 'POST'].includes(request.method)) {
      response.writeHead(405, { Allow: 'GET, POST' }).end()
      return true
    }
    let error = ''
    let status = 200
    const studentSession = request.headers.cookie?.match(/(?:^|;\s*)sms_student=([A-Za-z0-9_.:-]{1,300})(?:;|$)/)?.[1]
    const studentCookie = (token, age) => `sms_student=${token}; Path=/student-login; HttpOnly; SameSite=Strict; Max-Age=${age}`
    const portalPath = '/api/auth/student-portal/'
    const studentQuery = new URL(request.url, 'http://localhost').searchParams
    const showStudentPortal = async (profileError = '', saved = false) => {
      const { lessons, lesson_history: history = [], summary, attendance, instructors, licence, ...profile } = await backendApi(portalPath, { token: studentSession })
      licence.awareness_message = { saved: 'Awareness class status saved.', failed: 'Could not save the awareness class status. Please try again.' }[studentQuery.get('awareness')] || ''
      profile.message_error = studentQuery.get('message') === 'failed' ? 'Could not mark the message as read. Please try again.' : ''
      summary.availability_message = { saved: 'Your availability was saved. Your instructor can see your response.', failed: 'Could not update availability. The lesson may have changed or started. Refresh and try again.' }[studentQuery.get('availability')] || ''
      summary.attendance_message = { saved: 'Attendance saved. Your instructor will review it.', failed: 'Attendance could not be saved. Check the course and class type, then try again.' }[studentQuery.get('attendance')] || ''
      summary.proof_message = { saved: 'Payment screenshot submitted. Awaiting staff verification; your balance has not changed.', invalid: 'Enter the amount paid and choose a PNG or JPEG screenshot up to 5 MB.', failed: 'Screenshot could not be uploaded. Please try again.' }[studentQuery.get('proof')] || ''
      const uploadMessage = { saved: 'Document uploaded.', invalid: 'Choose a PDF, PNG or JPEG file up to 5 MB.', failed: 'Upload failed. Try again.' }[studentQuery.get('upload')] ?? ''
      sendPage(response, status, page('Student Dashboard', renderStudentLessons(profile, { upcoming: lessons, history }, summary, profileError, saved, attendance, instructors, licence, uploadMessage), true))
    }
    const licenceKind = new URL(request.url, 'http://localhost').searchParams.get('licence')
    if (request.method === 'GET' && ['ll', 'dl'].includes(licenceKind)) {
      if (!studentSession) redirect(response, '/student-login')
      else {
        try {
          await sendLicenceDownload(response, `${portalPath}?licence=${licenceKind}`, studentSession)
        } catch {
          response.writeHead(503).end()
        }
      }
      return true
    }
    if (request.method === 'GET' && studentSession) {
      try {
        await showStudentPortal('', new URL(request.url, 'http://localhost').searchParams.get('saved') === '1')
        return true
      } catch (failure) {
        if (failure.status === 401) response.setHeader('Set-Cookie', studentCookie('', 0))
        else {
          status = 503
          error = 'Student portal is temporarily unavailable. Try again shortly.'
        }
      }
    }
    if (request.method === 'POST') {
      const origin = request.headers.origin
      if (!isAllowedOrigin(request)) {
        response.writeHead(403).end()
        return true
      }
      const licenceUpload = studentQuery.get('action') === 'licence-upload'
      const feeUpload = studentQuery.get('action') === 'fee-proof'
      if ((licenceUpload || feeUpload) && !studentSession) {
        redirect(response, '/student-login')
        return true
      }
      const chunks = []
      let bytes = 0
      for await (const chunk of request) {
        bytes += chunk.length
        if (bytes > (licenceUpload || feeUpload ? 5 * 1024 * 1024 + 8192 : 4096)) {
          if (feeUpload) redirect(response, '/student-login?proof=invalid#student-fees')
          else if (licenceUpload) redirect(response, '/student-login?upload=invalid#student-licence')
          else response.writeHead(413).end()
          return true
        }
        chunks.push(chunk)
      }
      if (licenceUpload || feeUpload) {
        let result = 'saved'
        try {
          const data = await new Response(Buffer.concat(chunks), { headers: { 'Content-Type': request.headers['content-type'] } }).formData()
          if (feeUpload && data.get('payment_method') === 'office') data.set('reference', '[Office payment] ' + String(data.get('reference') ?? '').slice(0, 80))
          await backendApi(portalPath + (feeUpload ? '?action=fee-proof' : ''), { token: studentSession, method: 'POST', data })
        } catch (failure) {
          if (failure.status === 401) {
            redirect(response, '/student-login', studentCookie('', 0))
            return true
          }
          result = failure.status === 400 || failure instanceof TypeError ? 'invalid' : 'failed'
        }
        redirect(response, feeUpload ? `/student-login?proof=${result}#student-fees` : `/student-login?upload=${result}#student-licence`)
        return true
      }
      const fields = new URLSearchParams(Buffer.concat(chunks).toString('utf8'))
      if (['awareness-complete', 'awareness-status'].includes(fields.get('action'))) {
        if (!studentSession) { redirect(response, '/student-login'); return true }
        if (!['true', 'false'].includes(fields.get('completed'))) {
          redirect(response, '/student-login?awareness=failed#student-licence'); return true
        }
        try {
          await backendApi(portalPath + '?action=' + fields.get('action'), {
            token: studentSession, method: 'POST', data: { completed: fields.get('completed') === 'true' },
          })
          redirect(response, '/student-login?awareness=saved#student-licence')
        } catch (failure) {
          if (failure.status === 401) redirect(response, '/student-login', studentCookie('', 0))
          else redirect(response, '/student-login?awareness=failed#student-licence')
        }
        return true
      }
      if (fields.get('action') === 'message-read') {
        if (!studentSession) { redirect(response, '/student-login'); return true }
        try {
          await backendApi(portalPath + '?action=message-read', { token: studentSession, method: 'POST', data: { message: fields.get('message') } })
          redirect(response, '/student-login#student-notifications')
        } catch (failure) {
          if (failure.status === 401) redirect(response, '/student-login', studentCookie('', 0))
          else redirect(response, '/student-login?message=failed#student-notifications')
        }
        return true
      }
      if (fields.get('action') === 'lesson-attendance') {
        if (!studentSession) { redirect(response, '/student-login'); return true }
        const [class_course, class_type] = (fields.get('class_choice') || '').split(':')
        try {
          await backendApi(portalPath + '?action=attendance', {token: studentSession, method: 'POST', data: {
            lesson: fields.get('lesson'), starts_at: fields.get('starts_at'), attendance: fields.get('attendance'),
            ...(fields.get('attendance') === 'present' && class_course ? {class_course, class_type} : {}),
          }})
          redirect(response, '/student-login?attendance=saved#lessons')
        } catch (failure) {
          if (failure.status === 401) redirect(response, '/student-login', studentCookie('', 0))
          else redirect(response, '/student-login?attendance=failed#lessons')
        }
        return true
      }
      if (fields.get('action') === 'lesson-availability') {
        if (!studentSession) { redirect(response, '/student-login'); return true }
        try {
          await backendApi(portalPath + '?action=availability', {token: studentSession, method: 'POST', data: {
            lesson: fields.get('lesson'), starts_at: fields.get('starts_at'), availability: fields.get('availability'),
          }})
          redirect(response, '/student-login?availability=saved#lessons')
        } catch (failure) {
          if (failure.status === 401) redirect(response, '/student-login', studentCookie('', 0))
          else redirect(response, '/student-login?availability=failed#lessons')
        }
        return true
      }
      if (fields.get('action') === 'sign-out') {
        redirect(response, '/student-login', studentCookie('', 0))
        return true
      }
      if (fields.get('action') === 'profile') {
        if (!studentSession) {
          redirect(response, '/student-login')
          return true
        }
        try {
          const data = Object.fromEntries(['name', 'phone', 'email', 'address', 'guardian_name', 'guardian_phone', 'emergency_contact_name', 'emergency_contact_phone', 'emergency_contact_relationship'].filter(field => fields.has(field)).map(field => [field, fields.get(field)]))
          await backendApi(portalPath, { token: studentSession, method: 'PATCH', data })
          redirect(response, '/student-login?saved=1#student-profile')
        } catch (failure) {
          if (failure.status === 401) redirect(response, '/student-login', studentCookie('', 0))
          else {
            status = failure.status === 400 ? 400 : 503
            try {
              await showStudentPortal(status === 400 ? 'Check your personal, contact and emergency contact details.' : 'Could not save your details. Try again shortly.')
            } catch {
              sendPage(response, 503, page('Student portal unavailable', '<main class="panel"><h1>Student portal unavailable</h1><a href="/student-login#student-profile">Back to My Profile</a></main>'))
            }
          }
        }
        return true
      }
      try {
        const { session } = await backendApi('/api/auth/student-login/', {
          method: 'POST',
          data: { name: fields.get('name'), birth_date: fields.get('birthDate'), access_code: fields.get('accessCode') },
        })
        redirect(response, '/student-login', studentCookie(session, sessionLifetime))
        return true
      } catch (failure) {
        status = [400, 401].includes(failure.status) ? 401 : failure.status === 429 ? 429 : 503
        error = status === 401 ? 'Check your name, date of birth and access code.' : status === 429
          ? 'Too many sign-in attempts. Try again in a minute.' : 'Student sign-in is temporarily unavailable. Try again shortly.'
      }
    }
    const today = new Date()
    const cutoffYear = today.getFullYear() - 18
    const cutoffDay = Math.min(today.getDate(), new Date(cutoffYear, today.getMonth() + 1, 0).getDate())
    const latestBirthDate = [cutoffYear, String(today.getMonth() + 1).padStart(2, '0'), String(cutoffDay).padStart(2, '0')].join('-')
    sendPage(response, status, page('Student login', `<main class="login">
      <section class="login-intro" aria-labelledby="student-portal-title">
        <h2 id="student-portal-title">Your driving lessons</h2>
        <img src="/about-driving.webp" alt="">
      </section>
      <section class="login-form" aria-labelledby="student-login-title">
        <div class="login-brand"><img src="/sms-logo.jpg" alt=""> SMS Motor Driving School</div>
        <h1 id="student-login-title">Student login</h1>
        ${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : ''}
        <form method="post" action="/student-login">
          <label for="student-name">Full name</label>
          <input id="student-name" name="name" autocomplete="name" maxlength="120" required>
          <label for="student-birth-date">Date of birth</label>
          <input id="student-birth-date" name="birthDate" type="date" autocomplete="bday" max="${latestBirthDate}" aria-describedby="student-age-limit" required>
          <small id="student-age-limit">You must be at least 18 years old.</small>
          <label for="student-access-code">Student access code</label>
          <input id="student-access-code" name="accessCode" type="password" autocomplete="current-password" minlength="5" maxlength="24" autocapitalize="none" spellcheck="false" required>
          <small>Enter your name and four digits, such as Akhil4821. Existing long codes also work.</small>
          <button type="submit">Submit</button>
        </form>
        <p class="login-register">New to the driving school? <a href="/register">Register here</a></p>
        <p class="login-home"><a href="/login">Back to staff sign-in</a></p>
      </section>
    </main>`, false, true))
    return true
  }

  const now = Date.now()
  for (const [key, session] of sessions) {
    if (session.expiry <= now) sessions.delete(key)
  }
  const token = request.headers.cookie?.match(/(?:^|;\s*)sms_staff=([A-Za-z0-9_-]+)(?:;|$)/)?.[1]
  const session = sessions.get(token) ?? openSession(token, now)
  if (session && !sessions.has(token)) sessions.set(token, session)
  if (pathname === '/payment-notifications') {
    if (request.method !== 'GET' || !session) { response.writeHead(403).end(); return true }
    try {
      const data = await backendApi('/api/students/payment-reviews/', { token: session.apiToken })
      response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ pending_count: pendingPaymentCount(data) }))
    } catch (error) { response.writeHead(error.status || 503).end() }
    return true
  }
  if (licenceForm14) {
    if (request.method !== 'GET') response.writeHead(405, { Allow: 'GET' }).end()
    else if (!session) redirect(response, '/login')
    else {
      try {
        const row = await backendApi(`/api/students/licences/${licenceForm14[1]}/`, { token: session.apiToken })
        sendPage(response, 200, page('Form 14', renderForm14Preview(row), true))
      } catch (error) {
        if ([401, 403].includes(error.status)) redirect(response, '/login', cookie('', 0))
        else sendPage(response, error.status === 404 ? 404 : 503, page('Form 14 unavailable', '<main class="panel"><h1>Could not open Form 14</h1><p>Return to Licence &amp; RTO and try again.</p><a href="/dashboard?tab=licences">Back to Licence &amp; RTO</a></main>', true))
      }
    }
    return true
  }
  if (session && pathname === '/dashboard') {
    try {
      const profile = await backendApi('/api/auth/me/', { token: session.apiToken })
      session.role = profile.role
      const accessFilters = new URL(request.url, 'http://localhost').searchParams
      if (session.role === 'instructor' && !accessFilters.get('tab') && request.method === 'GET') {
        redirect(response, '/dashboard?tab=bookings')
        return true
      }
      if (!canAccessDashboard(session.role, accessFilters, request.method)) {
        sendPage(response, 403, page('Access restricted', '<main class="panel"><h1>Access restricted</h1><p>Your staff role does not have access to this page or action.</p><a href="/dashboard">Return to your dashboard</a></main>'))
        return true
      }
    } catch (error) {
      if ([401, 403].includes(error.status)) redirect(response, '/login', cookie('', 0))
      else sendPage(response, 503, page('Access unavailable', '<main class="panel"><h1>Could not verify staff access</h1><p>Please reload the page.</p></main>'))
      return true
    }
  }
  if (licenceDocument || licenceForm14Pdf || licenceExport || feeProofId || winnerPhotoId) {
    if (request.method !== 'GET') response.writeHead(405, { Allow: 'GET' }).end()
    else if (!session) redirect(response, '/login')
    else {
      const query = new URL(request.url, 'http://localhost').searchParams
      const path = winnerPhotoId ? `/api/catalog/winners/${winnerPhotoId}/photo/` : feeProofId ? `/api/students/fee-proofs/${feeProofId}/` : licenceDocument ? `/api/students/licences/${licenceDocument[1]}/documents/${licenceDocument[2]}/` : licenceForm14Pdf ? `/api/students/licences/${licenceForm14Pdf[1]}/form14.pdf`
        : `/api/students/licences/export.${licenceExport[1]}?${query}`
      try {
        await sendLicenceDownload(response, path, session.apiToken)
      } catch {
        response.writeHead(503).end()
      }
    }
    return true
  }
  if (billId || reportId) {
    if (request.method !== 'GET') response.writeHead(405, { Allow: 'GET' }).end()
    else if (!session) redirect(response, '/login')
    else {
      try {
        const report = reportId ? session.conversation?.find(item => item.id === reportId) : null
        const headers = { Authorization: `Token ${session.apiToken}` }
        const download = reportId && (!report || report.downloadId)
          ? await backendFetch(`/api/assistant/reports/${reportId}/pdf/`, { headers }, 20_000)
          : report
          ? await backendFetch('/api/assistant/pdf/', {
            method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: report.question, title: report.title, summary: report.summary, columns: report.columns, rows: report.rows }),
          }, 20_000)
          : await backendFetch(`/api/vehicles/maintenance/${billId}/bill/`, { headers }, 15_000)
        if ([401, 403].includes(download.status)) {
          sessions.delete(token)
          redirect(response, '/login', cookie('', 0))
        } else if (reportId && download.status === 404) {
          sendPage(response, 410, page('Report unavailable', '<main class="panel"><h1>This report is no longer available</h1><p>Reports are available for 24 hours to the staff member who requested them. Ask Maya the question again to generate a new PDF.</p><a href="/dashboard?assistant=open">Return to Maya</a></main>'))
        } else if (!download.ok) {
          response.writeHead(download.status).end()
        } else {
          const content = Buffer.from(await download.arrayBuffer())
          response.writeHead(200, {
            'Content-Type': download.headers.get('content-type'),
            'Content-Disposition': download.headers.get('content-disposition') || 'attachment',
            'X-Content-Type-Options': 'nosniff',
          }).end(content)
        }
      } catch {
        response.writeHead(503).end()
      }
    }
    return true
  }

  if (request.method === 'GET' && pathname === '/dashboard') {
    if (!session) {
      redirect(response, '/login')
      return true
    }
    try {
      const filters = new URL(request.url, 'http://localhost').searchParams
      const historyId = filters.get('class-history')
      if (filters.get('tab') === 'attendance' && filters.get('download') === 'csv' && /^[1-9]\d{0,17}$/.test(historyId || '')) {
        const history = await backendApi(`/api/attendance/class-history/${historyId}/`, { token: session.apiToken })
        response.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="class-history-${historyId}.csv"`, 'Cache-Control': 'no-store' })
        response.end(classHistoryCsv(history))
        return true
      }
      if (filters.get('tab') === 'assistant') {
        filters.delete('tab')
        filters.set('assistant', 'open')
        redirect(response, '/dashboard?' + filters)
        return true
      }
      const api = path => backendApi(path, { token: session.apiToken })
      let content = await renderDashboard(filters, api, escapeHtml(session.username))
      if (['manager', 'reception'].includes(session.role)) {
        const paymentCount = await api('/api/students/payment-reviews/').then(pendingPaymentCount).catch(() => 0)
        const notice = `<section class="staff-attendance-notice staff-attendance-attention" data-payment-notice aria-label="Payment notifications"${paymentCount ? '' : ' hidden'}>
          <span class="staff-attendance-notice-icon" aria-hidden="true">₹</span><div><strong data-payment-count>${paymentCount} student payment submissions need review</strong><p>Check uploaded receipts before approving payments.</p></div>
          <a href="/dashboard?tab=payment-reviews&amp;status=pending">Review payments ↗</a></section><script type="module" src="/payment-notifications.mjs"></script>`
        content = content.replace('<main class="crm-main" id="overview">', `<main class="crm-main" id="overview">${notice}`)
      }
      sendPage(response, 200, page('CRM Dashboard', content + (session.role === 'manager' ? renderAssistantWidget(filters, session.conversation) : ''), true))
    } catch (error) {
      if ([401, 403].includes(error.status)) {
        sessions.delete(token)
        redirect(response, '/login', cookie('', 0))
      } else {
        sendPage(response, 503, page('CRM temporarily unavailable',
          '<main class="panel"><h1>CRM temporarily unavailable</h1><p>Check that the Django server is running and reload the dashboard.</p></main>'))
      }
    }
  } else if (request.method === 'GET' && pathname === '/login') {
    if (session) redirect(response, '/dashboard')
    else sendPage(response, 200, signIn())
  } else if (request.method === 'POST') {
    const origin = request.headers.origin
    if (!isAllowedOrigin(request)) {
      response.writeHead(403).end()
      return true
    }

    if (pathname === '/logout') {
      if (session) {
        try {
          await backendApi('/api/auth/logout/', { token: session.apiToken, method: 'POST' })
        } catch (error) {
          if (![401, 403].includes(error.status)) {
            sendPage(response, 503, page('Sign-out unavailable',
              '<main class="panel"><h1>Sign-out unavailable</h1><p>Check the Django server and try again.</p><form method="post" action="/logout"><button type="submit">Retry sign out</button></form></main>'))
            return true
          }
        }
      }
      sessions.delete(token)
      redirect(response, '/login', cookie('', 0))
      return true
    }

    const filters = new URL(request.url, 'http://localhost').searchParams
    const tab = filters.get('tab')
    const paymentReview = pathname === '/dashboard' && tab === 'payment-reviews' && /^[1-9]\d{0,17}$/.test(filters.get('review') ?? '') ? filters.get('review') : null
    const receptionFeeStudent = pathname === '/dashboard' && tab === 'finance' && session?.role === 'reception' && /^[1-9]\d{0,17}$/.test(filters.get('fee-student') ?? '') ? filters.get('fee-student') : null
    const payrollAction = request.method === 'POST' && pathname === '/dashboard' && tab === 'payroll' && session?.role === 'manager'
    const staffAttendanceAction = request.method === 'POST' && pathname === '/dashboard' && tab === 'staff-attendance' && ['submit', 'review'].includes(filters.get('action')) ? filters.get('action') : null
    const staffUser = pathname === '/dashboard' && tab === 'users' ? userAction(filters) : null
    const winner = request.method === 'POST' && pathname === '/dashboard' && tab === 'winners' ? winnerAction(filters) : null
    const studentMessage = pathname === '/dashboard' && tab === 'messages' && filters.get('action') === 'send'
    const enquiryId = pathname === '/dashboard' && tab === 'enquiries' && /^[1-9]\d{0,17}$/.test(filters.get('update-enquiry') ?? '') ? filters.get('update-enquiry') : null
    const licenceId = pathname === '/dashboard' && tab === 'licences' && /^[1-9]\d{0,17}$/.test(filters.get('student') ?? '') ? filters.get('student') : null
    const accessAction = filters.has('issue-access') ? 'issue-access' : filters.has('reject') ? 'reject' : 'approve'
    const requestedRegistration = filters.get(accessAction)
    const approvalId = pathname === '/dashboard' && (accessAction === 'issue-access' ? tab === 'student-keys' : ['students', 'enquiries'].includes(tab)) && /^\d+$/.test(requestedRegistration ?? '') ? requestedRegistration : null
    const scheduleLesson = pathname === '/dashboard' && tab === 'bookings' && filters.get('action') === 'schedule'
    const markLesson = pathname === '/dashboard' && tab === 'bookings' && ['mark-attendance', 'approve-attendance', 'update-lesson', 'delete-lesson'].includes(filters.get('action'))
      && /^[1-9]\d{0,17}$/.test(filters.get('lesson') ?? '')
    const assistant = pathname === '/dashboard' && filters.get('assistant') === 'ask'
    const isInstructor = tab === 'instructors'
    const isBranch = tab === 'branches'
    const vehicle = pathname === '/dashboard' && tab === 'vehicles' ? vehicleAction(filters) : null
    const recordAction = isBranch ? branchAction : isInstructor ? instructorAction : studentAction
    const target = pathname === '/dashboard' && ['students', 'payments', 'finance', 'instructors', 'branches'].includes(tab) && (!['payments', 'finance'].includes(tab) || filters.get('action') === 'edit') && recordAction(filters)
    const paymentProof = target?.action === 'edit' && ['payments', 'finance'].includes(tab) && /^[1-9]\d{0,17}$/.test(filters.get('proof') ?? '') ? filters.get('proof') : null
    const attendance = pathname === '/dashboard' && filters.get('tab') === 'attendance' ? attendanceFilters(filters) : null
    if (pathname === '/dashboard' && !paymentReview && !receptionFeeStudent && !payrollAction && !winner && !studentMessage && !staffUser && !enquiryId && !assistant && !approvalId && !scheduleLesson && !markLesson && !licenceId && !staffAttendanceAction && ((!vehicle && !attendance && (!target || target.action === 'view')) || (attendance?.period === 'month' && filters.get('action') !== 'training-plan'))) {
      response.writeHead(405, { Allow: 'GET' }).end()
      return true
    }
    if ((paymentReview || winner || studentMessage || staffUser || enquiryId || target || attendance || vehicle || assistant || approvalId || scheduleLesson || markLesson || licenceId || staffAttendanceAction) && !session) {
      redirect(response, '/login')
      return true
    }

    let fields
    const multipart = (winner || vehicle?.section === 'maintenance' || licenceId) && request.headers['content-type']?.startsWith('multipart/form-data;')
    const bodyLimit = multipart ? (winner ? 3 : licenceId ? 15 : 5) * 1024 * 1024 + 65_536 : studentMessage ? 262144 : target || vehicle || licenceId ? 32768 : 8192
    const chunks = []
    let length = 0
    try {
      for await (const chunk of request) {
        length += chunk.length
        if (length > bodyLimit) {
          response.writeHead(413).end()
          return true
        }
        chunks.push(chunk)
      }
      const body = Buffer.concat(chunks)
      fields = multipart
        ? await new Response(body, { headers: { 'Content-Type': request.headers['content-type'] } }).formData()
        : new URLSearchParams(body.toString('utf8'))
    } catch {
      response.writeHead(400).end()
      return true
    }

    if (payrollAction) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      const action = fields.get('action')
      let data
      if (action === 'profile') {
        const [type, id] = (fields.get('person') || '').split(':')
        if (!['instructor', 'reception'].includes(type) || !/^[1-9]\d*$/.test(id || '')) { response.writeHead(400).end(); return true }
        data = { action, ...(fields.get('id') ? { id: fields.get('id') } : {}), [type]: id, branch: fields.get('branch'),
          monthly_salary: type === 'reception' ? fields.get('monthly_salary') : '0',
          daily_rate: type === 'instructor' ? fields.get('daily_rate') : null,
          frequency: type === 'instructor' ? 'daily' : 'monthly', active: fields.get('active') !== 'false' }
      } else if (action === 'daily') {
        const day = fields.get('daily_date') || ''
        data = { action: 'payment', profile: fields.get('profile'), kind: 'salary', amount: fields.get('amount'),
          paid_on: fields.get('paid_on'), period_start: day, period_end: day, reference: '', notes: '' }
      } else if (action === 'payment') {
        data = Object.fromEntries(['action','profile','kind','amount','paid_on','period_start','period_end','reference','notes'].map(key => [key, fields.get(key) || '']))
      } else { response.writeHead(400).end(); return true }
      try {
        await api('/api/payroll/', { method: 'POST', data })
        const month = fields.get('month')
        const branch = fields.get('branch_filter')
        const query = new URLSearchParams({ tab: 'payroll', saved: '1' })
        if (/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) query.set('month', month)
        if (branch) query.set('branch', branch)
        const staff = fields.get('staff_filter')
        if (/^[1-9]\d*$/.test(staff || '')) query.set('staff', staff)
        redirect(response, '/dashboard?' + query)
      } catch (error) {
        const message = error.details ? Object.values(error.details).flat().join(' ') : 'Could not save payroll.'
        try { sendPage(response, error.status || 503, page('Payroll', await renderDashboard(filters, api, session.username, { message }), true)) }
        catch { sendPage(response, 503, page('Payroll', '<main class="panel">Payroll unavailable.</main>', true)) }
      }
      return true
    }
    if (staffAttendanceAction) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      const data = staffAttendanceAction === 'submit'
        ? { date: fields.get('date'), kind: fields.get('kind'), reason: fields.get('reason') || '' }
        : { action: fields.get('decision'), id: fields.get('id'), reason: fields.get('reason') || '' }
      try {
        await api('/api/staff-attendance/', { method: 'POST', data })
        redirect(response, '/dashboard?tab=staff-attendance&saved=1')
      } catch (error) {
        if ([401, 403].includes(error.status)) { response.writeHead(error.status).end('Access restricted'); return true }
        const message = error.details ? Object.values(error.details).flat().join(' ') : 'Could not update staff attendance.'
        try { sendPage(response, error.status || 503, page('Attendance & notifications', await renderDashboard(filters, api, session.username, { message }), true)) }
        catch { sendPage(response, 503, page('Attendance unavailable', '<main class="panel"><h1>Could not update attendance</h1><a href="/dashboard?tab=staff-attendance">Return to attendance</a></main>')) }
      }
      return true
    }

    if (paymentReview) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      api.role = session.role
      const data = { decision: fields.get('decision'), note: fields.get('note') || '' }
      try {
        await api(`/api/students/payment-reviews/${paymentReview}/`, { method: 'POST', data })
        const status = data.decision === 'approve' ? 'approved' : 'rejected'
        redirect(response, `/dashboard?tab=payment-reviews&status=${status}&saved=1`)
      } catch (error) {
        const message = error.details ? Object.values(error.details).flat().join(' ') : 'Could not review payment.'
        const filters = new URLSearchParams({ tab: 'payment-reviews' })
        sendPage(response, error.status || 503, page('Payment review', await renderDashboard(filters, api, session.username, { message }), true))
      }
      return true
    }
    if (receptionFeeStudent) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      const values = { student: receptionFeeStudent, total_fee: fields.get('total_fee'), amount_paid: fields.get('amount_paid') }
      try {
        await api('/api/auth/finance/', { method: 'PATCH', data: values })
        redirect(response, '/dashboard?tab=finance&saved=payment')
      } catch (error) {
        if ([401, 403].includes(error.status)) { response.writeHead(error.status).end('Access restricted'); return true }
        const message = error.details ? Object.values(error.details).flat().join(' ') : 'Could not save fee details.'
        sendPage(response, error.status || 503, page('Fee details', await renderDashboard(filters, api, session.username, { message }), true))
      }
      return true
    }
    if (paymentProof) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      const values = Object.fromEntries(['amount', 'payment_method', 'reference'].map(key => [key, String(fields.get(key) ?? '').trim()]))
      try {
        const student = await api(`/api/students/${target.id}/`)
        if (!student.payment_proofs?.some(proof => String(proof.id) === paymentProof)) {
          throw Object.assign(new Error('Receipt not found for this student.'), { status: 404, details: { detail: ['Receipt not found for this student.'] } })
        }
        await api(`/api/students/fee-proofs/${paymentProof}/`, { method: 'PATCH', data: values })
        redirect(response, `${studentListUrl(filters)}&student=${target.id}&action=edit&saved=receipt`)
      } catch (error) {
        if ([401, 403].includes(error.status)) { response.writeHead(error.status).end('Access restricted'); return true }
        if (error.status === 404) {
          const back = escapeHtml(`${studentListUrl(filters)}&student=${target.id}&action=edit`)
          sendPage(response, 404, page('Receipt not found', `<main class="panel"><h1>Receipt not found</h1><p>Receipt not found for this student. No payment details were changed.</p><a href="${back}">Return to payment details</a></main>`, true))
          return true
        }
        const message = error.details ? Object.values(error.details).flat().join(' ') : 'Could not save receipt details. Try again.'
        try { sendPage(response, error.status || 503, page('Payment details', await renderDashboard(filters, api, session.username, { message, values, proofId: paymentProof }), true)) }
        catch { sendPage(response, 503, page('Payments unavailable', '<main class="panel"><h1>Could not save receipt details</h1><a href="/dashboard?tab=finance">Return to Finance</a></main>')) }
      }
      return true
    }
    if (winner) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      const values = {
        name: String(fields.get('name') || '').trim(), caption: String(fields.get('caption') || '').trim(),
        display_order: String(fields.get('display_order') || '0'), is_active: fields.get('is_active') === 'true',
      }
      try {
        if (winner.action === 'delete') {
          await api(`/api/catalog/winners/${winner.id}/`, { method: 'DELETE' })
          redirect(response, '/dashboard?tab=winners&deleted=1')
          return true
        }
        const payload = new FormData()
        for (const [key, value] of Object.entries(values)) payload.set(key, String(value))
        const photo = fields.get('photo')
        if (photo?.size) payload.set('photo', photo, photo.name)
        await api(`/api/catalog/winners/${winner.id ? winner.id + '/' : ''}`, {
          method: winner.action === 'add' ? 'POST' : 'PATCH', data: payload, timeout: 30_000,
        })
        redirect(response, '/dashboard?tab=winners&saved=1')
      } catch (error) {
        const detail = Object.values(error.details ?? {}).flat().filter(value => typeof value === 'string').join(' ')
        const issue = { winner: detail || 'Could not save this winner. Try again.', values }
        try { sendPage(response, error.status || 503, page('Today’s Winners', await renderDashboard(filters, api, session.username, issue), true)) }
        catch { sendPage(response, 503, page('Winners unavailable', '<main class="panel"><h1>Could not save this winner</h1><a href="/dashboard?tab=winners">Return to Today’s Winners</a></main>')) }
      }
      return true
    }
    if (studentMessage) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      const students = fields.getAll('students').map(value => String(value).trim())
      const values = { students, title: (fields.get('title') || '').trim(), body: (fields.get('body') || '').trim() }
      try {
        if (students.length) {
          const result = await api('/api/students/messages/', { method: 'POST', data: values, timeout: 30000 })
          redirect(response, `/dashboard?tab=messages&sent=${result.sent_count}`)
        } else if (fields.get('student')) {
          await api('/api/students/messages/', { method: 'POST', data: { student: fields.get('student'), title: values.title, body: values.body } })
          redirect(response, '/dashboard?tab=messages&sent=1')
        } else throw new Error('Select at least one student.')
      } catch (error) {
        if ([401, 403].includes(error.status)) { response.writeHead(error.status).end('Access restricted'); return true }
        const issue = { message: error.details ? Object.values(error.details).flat().join(' ') : error.status ? 'The message could not be sent. Please try again.' : error.message, values }
        try { sendPage(response, error.status || 503, page('Messages', await renderDashboard(filters, api, escapeHtml(session.username), issue), true)) }
        catch { sendPage(response, 503, page('Messages unavailable', '<main class="panel"><h1>Messages unavailable</h1><a href="/dashboard?tab=messages">Back to Messages</a></main>')) }
      }
      return true
    }

    if (staffUser) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      const values = readUserFields(fields, staffUser.action)
      try {
        if (!canAccessDashboard(session.role, filters, 'POST')) { response.writeHead(403).end(); return true }
        if (['add', 'password'].includes(staffUser.action) && fields.get('password') !== fields.get('password_confirm')) {
          throw Object.assign(new Error('Passwords do not match.'), { status: 400, details: { password: ['Passwords do not match.'] } })
        }
        await api('/api/auth/users/' + (staffUser.id ? staffUser.id + '/' : ''), {
          method: staffUser.action === 'add' ? 'POST' : staffUser.action === 'delete' ? 'DELETE' : 'PATCH',
          ...(staffUser.action !== 'delete' ? { data: values } : {}),
        })
        redirect(response, userListUrl + '&saved=1')
      } catch (error) {
        if ([401, 403].includes(error.status)) { response.writeHead(error.status).end('Access restricted'); return true }
        delete values.password
        const issue = { message: error.details ? Object.values(error.details).flat().join(' ') : 'The user account could not be updated. Please try again.', values }
        try {
          sendPage(response, error.status || 503, page('Users', await renderDashboard(filters, api, escapeHtml(session.username), issue), true))
        } catch { sendPage(response, 503, page('Users unavailable', '<main class="panel"><h1>Users unavailable</h1><a href="/dashboard?tab=users">Back to Users</a></main>')) }
      }
      return true
    }

    if (licenceId) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      const payload = new FormData()
      for (const [key, value] of fields) {
        if (typeof value === 'string' || value.size > 0) payload.set(key, value)
      }
      payload.set('instructor_approved', fields.get('instructor_approved') === 'true' ? 'true' : 'false')
      try {
        await api(`/api/students/licences/${licenceId}/`, { method: 'PATCH', data: payload, timeout: 30_000 })
        redirect(response, `/dashboard?tab=licences&student=${licenceId}&saved=1`)
      } catch (error) {
        const details = Object.values(error.details ?? {}).flat().filter(value => typeof value === 'string')
        const issue = { licence: details.join(' ') || 'Could not save the licence record. Try again.',
          values: Object.fromEntries([...payload].filter(([, value]) => typeof value === 'string')) }
        try {
          const content = await renderDashboard(filters, api, escapeHtml(session.username), issue)
          sendPage(response, error.status || 503, page('Licence &amp; RTO', content, true))
        } catch {
          sendPage(response, 503, page('Licence register unavailable', '<main class="panel"><h1>Licence register unavailable</h1><a href="/dashboard?tab=licences">Back to Licence &amp; RTO</a></main>'))
        }
      }
      return true
    }
    if (markLesson) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      const deleting = filters.get('action') === 'delete-lesson'
      const editing = filters.get('action') === 'update-lesson'
      const approving = filters.get('action') === 'approve-attendance'
      const lesson = filters.get('lesson')
      filters.delete('lesson')
      filters.delete('action')
      filters.delete('attendance')
      try {
        if (editing && !fields.getAll('students').length) throw new Error('Select at least one student for the lesson.')
        await api(`/api/lessons/${lesson}/`, { method: deleting ? 'DELETE' : 'PATCH', data: deleting ? undefined : editing ? { route: fields.get('route'), students: fields.getAll('students'), ...lessonTimeFields(fields.get('date'), fields.get('start_time'), fields.get('end_time')) } : approving ? { approve_attendance_student: fields.get('approve_attendance_student') } : { attendance: fields.get('attendance'), ...(fields.get('attendance_student') ? { attendance_student: fields.get('attendance_student') } : {}), ...(fields.get('class_type') ? { class_type: fields.get('class_type') } : {}), ...(fields.get('class_course') ? { class_course: fields.get('class_course') } : {}) } })
        redirect(response, `/dashboard?${filters}#lessons`)
      } catch (error) {
        const attendanceMark = Object.values(error.details ?? {}).flat().filter(value => typeof value === 'string').join(' ') || (error.status ? 'Could not save lesson changes. Check the details and try again.' : error.message)
        try {
          const content = await renderDashboard(filters, api, session.username, { attendanceMark })
          sendPage(response, error.status || 503, page('Dashboard', content, true))
        } catch {
          sendPage(response, 503, page('Attendance unavailable', '<main class="panel"><h1>Attendance unavailable</h1><a href="/dashboard?tab=bookings">Return to Driving Lessons</a></main>'))
        }
      }
      return true
    }
    if (scheduleLesson) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      const values = { ...Object.fromEntries(fields), students: fields.getAll('students') }
      const { students, instructor, vehicle, date, route, branch_id } = values
      try {
        const timing = lessonTimeFields(date, values.start_time, values.end_time)
        if (!students.length) throw new Error('Select at least one student for this lesson.')
        if (!branch_id || branch_id !== filters.get('branch')) throw new Error('Choose a branch before scheduling.')
        await api('/api/lessons/', { method: 'POST', data: {
          students, instructor, ...timing, route, branch_id, ...(vehicle ? { vehicle } : {}),
        } })
        const next = new URLSearchParams({ tab: 'bookings', date })
        if (filters.has('branch')) next.set('branch', filters.get('branch'))
        redirect(response, `/dashboard?${next}#lessons`)
      } catch (error) {
        const details = Object.values(error.details ?? {}).flat().filter(value => typeof value === 'string')
        const lesson = details.join(' ') || (error.status ? 'Could not schedule the lesson. Check the selections and try again.' : error.message)
        try {
          const content = await renderDashboard(filters, api, session.username, { lesson, values })
          sendPage(response, error.status || 400, page('Dashboard', content, true))
        } catch {
          sendPage(response, 503, page('Scheduling unavailable', '<main class="panel"><h1>Scheduling unavailable</h1><a href="/dashboard?tab=bookings">Return to Driving Lessons</a></main>'))
        }
      }
      return true
    }
    if (enquiryId) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      try {
        const status = fields.get('status')
        if (!['new', 'contacted', 'closed'].includes(status)) throw new Error('Choose a valid enquiry status.')
        const enquiry = await api(`/api/enquiries/${enquiryId}/`)
        if (enquiry.message.startsWith('Student registration request\n')) throw new Error('Use Approve to complete a student registration.')
        const branch = fields.get('branch')
        await api(`/api/enquiries/${enquiryId}/`, { method: 'PATCH', data: { status, ...(branch ? { branch } : {}) } })
        redirect(response, '/dashboard?tab=enquiries')
      } catch (error) {
        try {
          const content = await renderDashboard(filters, api, session.username, { approval: error.status ? 'Could not save enquiry status. Please try again.' : error.message })
          sendPage(response, error.status || 400, page('Dashboard', content, true))
        } catch {
          sendPage(response, 503, page('Enquiries unavailable', '<main class="panel"><h1>Could not save enquiry status</h1><a href="/dashboard?tab=enquiries">Return to enquiries</a></main>'))
        }
      }
      return true
    }
    if (approvalId) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      try {
        const action = accessAction === 'issue-access' ? 'access' : accessAction
        const result = await api(accessAction === 'issue-access' ? `/api/students/${approvalId}/access/` : `/api/enquiries/${approvalId}/${action}/`, {
          method: 'POST',
          data: accessAction === 'issue-access' ? (fields.get('birth_date') ? { birth_date: fields.get('birth_date') } : {}) : accessAction === 'reject' ? { reason: (fields.get('reason') || '').trim() } : { branch: fields.get('branch'), ...(fields.has('courses_present') ? { courses: fields.getAll('courses') } : { course: fields.get('course') }) },
        })
        if (accessAction === 'reject') {
          redirect(response, `/dashboard?tab=${tab}&rejected=1`)
          return true
        }
        if (result.access_code) {
          const whatsapp = studentAccessWhatsApp(result)
          const whatsappRequested = fields.get('delivery') === 'whatsapp'
          response.setHeader('Referrer-Policy', 'no-referrer')
          sendPage(response, 200, page('Student access code', `<main class="panel">
            <h1>Student access code</h1>
            <p>Share this code privately with ${escapeHtml(result.name)}. It is shown only on this page. Issuing a new code replaces the previous one.</p>
            <p><strong><code>${escapeHtml(result.access_code)}</code></strong></p>
            ${whatsapp ? `<p>${whatsappRequested ? 'Your code is ready. ' : ''}Open WhatsApp, check the recipient and tap Send to share the prepared message.</p>
              <p><a class="student-action access-whatsapp-link" href="${escapeHtml(whatsapp)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open WhatsApp with access code</a></p>
              <p>Recipient: ${escapeHtml(result.phone)}. If WhatsApp does not open, share the code above through your usual WhatsApp chat. You can retry the link using the same code.</p>`
              : `<p role="alert">A valid WhatsApp number is not saved for this student. Update the phone number in Student Details. You can still share the code above privately.</p>`}
            <p><a href="/dashboard?tab=students">Go to Students</a> · <a href="/dashboard?tab=student-keys">Student keys</a></p>
          </main>`))
        } else {
          redirect(response, '/dashboard?tab=students')
        }
      } catch (error) {
        const details = Object.entries(error.details ?? {}).flatMap(([field, messages]) =>
          (Array.isArray(messages) ? messages : [messages])
            .filter(message => typeof message === 'string')
            .map(message => ['branch', 'course'].includes(field) ? `${field === 'branch' ? 'Branch' : 'Course'}: ${message}` : message))
        const approval = details.join(' ') || (accessAction === 'reject' ? 'Could not reject the registration. Please try again.' : accessAction === 'issue-access' ? 'Could not issue the student login code. Please try again.' : 'Could not approve the registration. Please try again.')
        try {
          const content = await renderDashboard(filters, api, session.username, { approval, rejectionId: accessAction === 'reject' ? approvalId : null, rejectionReason: fields.get('reason') || '' })
          sendPage(response, error.status || 503, page('Dashboard', content, true))
        } catch {
          sendPage(response, 503, page('Approval unavailable', '<main class="panel"><h1>Approval unavailable</h1><a href="/dashboard?tab=enquiries">Return to enquiries</a></main>'))
        }
      }
      return true
    }
    if (assistant) {
      const question = fields.get('question')?.trim()
      const conversation = session.conversation ?? []
      const api = path => backendApi(path, { token: session.apiToken })
      const branch = filters.get('branch')
      const sendAssistant = (status, issue) => {
        if (request.headers['x-assistant-panel'] === '1') {
          response.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' })
            .end(renderAssistantConversation(session.conversation ?? [], issue))
        } else {
          filters.set('assistant', 'open')
          redirect(response, '/dashboard?' + filters)
        }
      }
      try {
        await api('/api/auth/me/')
        if (!question || question.length > 500) {
          sendAssistant(400, { message: 'Enter a question of up to 500 characters.' })
          return true
        }
        const answer = await answerQuestion(question, api, branch, conversation.at(-1))
        const saved = await backendApi('/api/assistant/reports/', {
          token: session.apiToken, method: 'POST',
          data: { question, title: answer.title, summary: answer.summary, columns: answer.columns, rows: answer.rows },
        })
        answer.downloadId = saved.id
        session.conversation = [...(session.conversation ?? []), { id: randomBytes(16).toString('hex'), question, ...answer }].slice(-20)
        sendAssistant(200)
      } catch (error) {
        if ([401, 403].includes(error.status)) {
          sessions.delete(token)
          redirect(response, '/login', cookie('', 0))
          return true
        }
        sendAssistant(503, { message: 'The dashboard data is temporarily unavailable. Try again.' })
      }
      return true
    }

    if (target || attendance || vehicle) {
      const api = (path, options) => backendApi(path, { ...options, token: session.apiToken })
      const readFields = isBranch ? readBranchFields : isInstructor ? readInstructorFields : ['payments', 'finance'].includes(tab) ? fields => Object.fromEntries(['total_fee','amount_paid'].filter(key => fields.has(key)).map(key => [key, fields.get(key) === '' ? null : fields.get(key)])) : readStudentFields
      const values = vehicle ? readVehicleFields(vehicle.section, fields)
        : ['add', 'edit'].includes(target?.action) ? readFields(fields) : undefined
      const section = vehicle ? 'Vehicles' : attendance ? 'Attendance' : isBranch ? 'Branches' : isInstructor ? 'Instructors' : 'Students'
      try {
        if (vehicle) {
          const path = vehicle.action === 'add' ? vehicle.collection : `${vehicle.collection}${vehicle.id}/`
          const method = { add: 'POST', edit: 'PATCH', delete: 'DELETE' }[vehicle.action]
          const data = method === 'DELETE' ? undefined : vehiclePayload(values, multipart ? fields.get('bill') : null)
          await api(path, { method, data, timeout: 20_000 })
          redirect(response, vehicleListUrl(filters))
          return true
        }
        if (attendance) {
          await api('/api/attendance/', {
            method: 'POST',
            data: filters.get('action') === 'training-plan' ? { action: 'training-plan', person: fields.get('person'), ...trainingPlanFields(fields) } : { kind: attendance.kind, date: attendance.date, person: fields.get('person'), status: fields.get('status') },
          })
          redirect(response, attendanceUrl(attendance, filters.get('branch')))
          return true
        }
        const collection = `/api/${['payments', 'finance'].includes(tab) ? 'students' : tab}/`
        const path = `${collection}${target.id}/`
        if (target.action === 'add') {
          if (isBranch) {
            await api(collection, { method: 'POST', data: values })
            redirect(response, branchListUrl() + '&saved=1')
            return true
          }
          const prefix = isInstructor ? 'INS' : 'STU'
          const code = values.code?.trim() || `${prefix}-${randomBytes(6).toString('hex').toUpperCase()}`
          await api(collection, { method: 'POST', data: { ...values, code } })
        } else if (target.action === 'delete') {
          await api(path + (isInstructor ? '' : '?delete_lessons=1'), { method: 'DELETE' })
        } else {
          if (!isInstructor) delete values.code
          await api(path, { method: 'PATCH', data: values })
        }
        const listUrl = (isBranch ? branchListUrl : isInstructor ? instructorListUrl : studentListUrl)(filters)
        redirect(response, listUrl + (['payments', 'finance'].includes(tab) ? '&saved=payment' : ''))
      } catch (error) {
        if ([401, 403].includes(error.status)) {
          sessions.delete(token)
          redirect(response, '/login', cookie('', 0))
          return true
        }
        const message = isInstructor && error.status === 409 && target.action === 'delete'
          ? 'This instructor has linked records. Set their status to Inactive to keep the history.'
          : error.details ? Object.values(error.details).flat().join(' ')
            : attendance ? 'Attendance could not be saved.' : 'The record could not be changed.'
        try {
          const content = await renderDashboard(filters, api, escapeHtml(session.username), { message, values })
          sendPage(response, error.status ?? 503, page(section, content + (session.role === 'manager' ? renderAssistantWidget(filters, session.conversation) : ''), true))
        } catch {
          sendPage(response, 503, page(`${section} unavailable`,
            `<main class="panel"><h1>${section} unavailable</h1><p>Check the Django server and try again.</p></main>`))
        }
      }
      return true
    }

    try {
      validateSessionConfiguration()
      const account = await backendApi('/api/auth/login/', {
        method: 'POST',
        timeout: 30_000,
        data: { username: fields.get('username'), password: fields.get('password') },
      })
      sessions.delete(token)
      const newSession = { expiry: now + sessionLifetime * 1000, apiToken: account.token, username: account.username, role: account.role }
      const newToken = sealSession(newSession)
      sessions.set(newToken, newSession)
      redirect(response, '/dashboard', cookie(newToken, sessionLifetime))
    } catch (error) {
      if ([400, 401, 403].includes(error.status)) {
        sendPage(response, 401, signIn('Check your username and password and try again.'))
      } else if (error.status === 429) {
        sendPage(response, 429, signIn('Too many sign-in attempts. Try again in a minute.'))
      } else {
        // Log only diagnostic codes; never credentials, tokens or API bodies.
        const code = error.code || error.cause?.code || error.name
        console.error('Staff sign-in failed', { code, status: error.status })
        const message = error.code === 'SMS_SESSION_CONFIGURATION'
          ? 'Staff sign-in is not configured. Ask the site administrator to configure the session secret and redeploy.'
          : error.status === 404
            ? 'The staff sign-in service could not be found. Please contact the school.'
            : 'The staff sign-in service is temporarily unavailable. Please try again later.'
        sendPage(response, 503, signIn(message))
      }
    }
  } else {
    response.writeHead(405, { Allow: pathname === '/dashboard' ? 'GET' : pathname === '/logout' ? 'POST' : 'GET, POST' }).end()
  }
  return true
}
