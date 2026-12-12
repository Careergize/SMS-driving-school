import test from 'node:test'
import assert from 'node:assert/strict'
import { renderDrivingLessons } from './crm-calendar.mjs'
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
