import test from 'node:test'
import assert from 'node:assert/strict'
import { renderDrivingLessons, renderStudentLessons } from './crm-calendar.mjs'
import { roleDashboardMarkup } from './staff-roles.mjs'
const branches = [{id:'one',name:'First branch',label:'First branch'},{id:'two',name:'Second branch',label:'Second branch'}]
const students = [{id:1,name:'First learner',code:'S1',branch:'one'}, {id:2,name:'Second learner',code:'S2',branch:'one'}, {id:3,name:'Other branch learner',code:'S3',branch:'two'}]
const instructors = [{id:1,name:'First teacher',code:'I1',branch:'one'},{id:2,name:'Other branch teacher',code:'I2',branch:'two'}]
const render = selected => renderDrivingLessons(branches,selected,new Date('2026-12-07T00:00:00Z'),0,'6','',[],students,instructors,[],'2026-12-13')
test('scheduling requires a branch before offering named student selection', () => {
  const html = render(undefined)
  assert.match(html,/schedule-branch/)
  assert.doesNotMatch(html,/type="checkbox"/)
  assert.match(html,/Choose a branch and load its students/)
})
test('branch scheduling shows multiple named students and excludes other branches', () => {
  const html = render(branches[0])
  assert.match(html,/name="students" value="1"/)
  assert.match(html,/name="students" value="2"/)
  assert.doesNotMatch(html,/Other branch learner|Other branch teacher/)
  assert.ok(html.indexOf('schedule-branch') < html.indexOf('lesson-student-options'))
  assert.match(roleDashboardMarkup(html,'instructor'),/Select students/)
})

test('editing offers existing and new students, and scheduled lessons expose deletion', () => {
  const records = [{id:9,branch:'one',student:1,students:[1],student_names:['First learner'],student_name:'First learner',instructor_name:'First teacher',starts_at:'2026-12-13T09:00:00+05:30',duration_minutes:60,attendance:'scheduled',learner_count:1}]
  const html = renderDrivingLessons(branches,undefined,new Date('2026-12-07T00:00:00Z'),0,'6','',records,students,instructors,[],'2026-12-13')
  assert.match(html,/name="students" value="1" checked/)
  assert.match(html,/name="students" value="2"/)
  assert.doesNotMatch(html,/Other branch learner/)
  assert.match(html,/action=delete-lesson/)
  assert.match(roleDashboardMarkup(html,'instructor'),/Delete this lesson/)
  records[0].attendance='present'
  const completed = renderDrivingLessons(branches,undefined,new Date('2026-12-07T00:00:00Z'),0,'6','',records,students,instructors,[],'2026-12-13')
  assert.doesNotMatch(completed,/action=delete-lesson/)
})

test('each group student has a separate attendance submission', () => {
  const marks = [1,2,3,4].map((student,index)=>({student,name:`Learner ${student}`,attendance:['present','absent','late','scheduled'][index]}))
  const record = {id:15,branch:'one',student:1,students:[1,2,3,4],student_names:marks.map(m=>m.name),student_name:'Four learners',student_attendance:marks,instructor_name:'Teacher',starts_at:'2020-01-01T09:00:00+05:30',duration_minutes:60,attendance:'scheduled',learner_count:4}
  const html = renderDrivingLessons(branches,undefined,new Date('2019-12-30T00:00:00Z'),0,'6','',[record],students,instructors,[],'2020-01-01')
  for (const person of [1,2,3,4]) assert.match(html,new RegExp(`name="attendance_student" value="${person}"`))
  assert.equal((html.match(/action=mark-attendance/g)??[]).length,4)
  assert.match(html,/3\/4 marked/)
  assert.doesNotMatch(html,/Delete this lesson/)
})

test('student lesson cards offer availability only for eligible lessons', () => {
  const profile={name:'Sample learner',phone:'',branch:'School',course:'Manual'}
  const attendance={today:'2026-12-13',history:[],attended:0,late:0,absent:0,percentage:null}
  const summary={total:1,completed:0,remaining:1,payment_proofs:[]}
  const licence={record:{ll_result:'pending',dl_result:'pending',practice_status:'not-started'},documents:{},statuses:[]}
  const lesson={id:51,date:'2026-12-14',starts_at:'2026-12-14T09:00:00+05:30',ends_at:'2026-12-14T10:00:00+05:30',branch:'School',instructor:'Teacher',route:'Town loop',attendance:'scheduled',availability:'pending',can_set_availability:true}
  const render=()=>renderStudentLessons(profile,{upcoming:[lesson],history:[]},summary,'',false,attendance,[],licence,'')
  let html=render()
  assert.match(html,/student-lesson-card/)
  assert.match(html,/name="action" value="lesson-availability"/)
  assert.match(html,/name="lesson" value="51"/)
  assert.match(html,/value="available"/)
  assert.match(html,/value="unavailable"/)
  lesson.can_set_availability=false
  html=render()
  assert.doesNotMatch(html,/name="action" value="lesson-availability"/)
})

test('student notifications reflect availability and clear resolved reminders', () => {
  const profile={name:'Learner',phone:'',branch:'School',course:'Manual',emergency_contact_phone:'9999999999'}
  const attendance={today:'2026-12-13',history:[],attended:0,late:0,absent:0,percentage:null}
  const summary={total:1,completed:0,remaining:1,payment_proofs:[],pending_fees:0}
  const licence={record:{ll_result:'pending',dl_result:'pending',practice_status:'not-started'},documents:{},statuses:[]}
  const lesson={id:51,date:'2026-12-14',starts_at:'2026-12-14T09:00:00+05:30',ends_at:'2026-12-14T10:00:00+05:30',instructor:'<Teacher>',attendance:'scheduled',availability:'pending',can_set_availability:true}
  const render=()=>renderStudentLessons(profile,{upcoming:[lesson],history:[]},summary,'',false,attendance,[],licence,'').match(/<section class="student-notifications[\s\S]*?<\/section>/)[0]
  assert.match(render(),/Confirm your lesson availability/)
  assert.match(render(),/&lt;Teacher&gt;/)
  lesson.availability='unavailable'
  assert.match(render(),/Another class needed/)
  lesson.availability='available'
  assert.match(render(),/Your availability is confirmed/)
  assert.doesNotMatch(render(),/need attention|Fee balance pending|Add an emergency contact/)
  lesson.can_set_availability=false
  assert.match(render(),/No current lesson reminders/)
})
