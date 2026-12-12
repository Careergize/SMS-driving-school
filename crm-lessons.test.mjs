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
