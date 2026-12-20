import test from 'node:test'
import assert from 'node:assert/strict'
import { answerQuestion, renderAssistantWidget } from './crm-assistant.mjs'
import { understandQuestion } from './assistant-language.mjs'

const branches = [{ code: 'SMS-VCH', name: 'SMS Driving School – Vanchiyoor' }, { code: 'SMS-KUL', name: 'SMS Driving School – Kulathoor' }]
function fixture() {
  const requests = []
  return { requests, api: async path => {
    requests.push(path)
    const url = new URL(path, 'http://test')
    if (url.pathname === '/api/branches/') return branches
    if (url.pathname === '/api/students/') return [{ name: 'Learner', code: 'L1', branch: 'SMS-VCH', payment: 'unpaid', total_fee: '10000', amount_paid: '5000', course: 'manual', status: 'enrolled', enrolled_on: '2026-11-02' }]
    if (url.pathname === '/api/attendance/') return { rows: [{ name: 'Learner', branch: 'SMS-VCH', marks: { [url.searchParams.get('date')]: 'absent' } }] }
    if (url.pathname === '/api/vehicles/fuel/') return { entries: [], summary: { total_expense: '200', branches: [{ name: 'School', litres: 2, total_expense: '200' }] } }
    if (url.pathname === '/api/lessons/') return []
    throw new Error(path)
  } }
}

test('English, Malayalam, mixed-language and Manglish requests select the same fee data', async () => {
  for (const question of ['Who has pending fees?', 'ബാക്കി ഫീസ് ആരുടെയൊക്കെ?', 'ഫീസ് അടച്ചിട്ടില്ലാത്തവർ ആരൊക്കെ?', 'fees adachittilla aarkokke?', 'fees baaki ulla students aaru?']) {
    const { api, requests } = fixture()
    const result = await answerQuestion(question, api)
    assert.equal(result.title, 'Students with pending fees', question)
    assert.equal(result.rows[0][0], 'Learner')
    assert.ok(requests.some(path => path.startsWith('/api/students/')))
  }
})

test('Malayalam branches, relative dates, attendance status and named months scope the request', async () => {
  for (const question of ['വഞ്ചിയൂരിൽ ഇന്നലെ ഹാജരാകാത്തവർ ആരൊക്കെ?', 'vanchiyooril innale absent aayavar aaru?']) {
    const { api, requests } = fixture()
    const result = await answerQuestion(question, api)
    assert.equal(result.title, 'Daily students attendance')
    const request = new URL(requests.at(-1), 'http://test')
    assert.equal(request.searchParams.get('branch'), 'SMS-VCH')
    const now = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
    assert.equal(request.searchParams.get('date'), new Date(Date.parse(now) - 86400000).toISOString().slice(0, 10))
    assert.equal(result.rows[0][2], 'absent')
  }
  const { api, requests } = fixture()
  await answerQuestion('നവംബർ ൨൦൨൬ പരിശീലകരുടെ ഹാജർ', api)
  const request = new URL(requests.at(-1), 'http://test')
  assert.equal(request.searchParams.get('kind'), 'instructors')
  assert.equal(request.searchParams.get('date'), '2026-11-01')
  assert.equal(request.searchParams.get('period'), 'month')
})

test('Malayalam enrolment clarification retains the original period and resolves a branch reply', async () => {
  const { api, requests } = fixture()
  const question = 'കഴിഞ്ഞ മാസം ചേർന്നവർ എത്ര?'
  const first = await answerQuestion(question, api)
  assert.equal(first.title, 'Which branch?')
  await answerQuestion('കുളത്തൂർ', api, null, { question, ...first })
  assert.equal(new URL(requests.at(-1), 'http://test').searchParams.get('branch'), 'SMS-KUL')
})

test('paid requests and attendance negation keep opposite states distinct', async () => {
  const { api } = fixture()
  const paid = await answerQuestion('ഫീസ് അടച്ച കുട്ടികൾ ആരൊക്കെ?', api)
  assert.equal(paid.title, 'Students with paid fees')
  assert.equal(paid.rows.length, 0)
  const absent = await answerQuestion('Who was not present today?', api)
  assert.equal(absent.rows[0][2], 'absent')
})

test('Malayalam fuel grouping, classes and week dates reach their corresponding record queries', async () => {
  const { api, requests } = fixture()
  const result = await answerQuestion('ഈ മാസം ഇന്ധനച്ചെലവ് ബ്രാഞ്ച് തിരിച്ച്', api)
  assert.equal(result.title, 'Fuel expense by branch')
  await answerQuestion('ഈ ആഴ്ച ക്ലാസുകൾ', api)
  const request = new URL(requests.at(-1), 'http://test')
  assert.equal(request.pathname, '/api/lessons/')
  assert.equal((Date.parse(request.searchParams.get('date_to')) - Date.parse(request.searchParams.get('date_from'))) / 86400000, 6)
})

test('translation preserves identifiers, dates and word boundaries; voice controls are explicit', () => {
  assert.equal(understandQuestion('BAKI fees for BAKI123 2026-12-20'), 'pending fees for BAKI123 2026-12-20')
  const html = renderAssistantWidget(new URLSearchParams())
  assert.match(html, /value="ml-IN"/)
  assert.match(html, /assistant-microphone/)
  assert.match(html, /Send automatically after speaking/)
  assert.doesNotMatch(html, /id="assistant-voice-auto" checked/)
})
