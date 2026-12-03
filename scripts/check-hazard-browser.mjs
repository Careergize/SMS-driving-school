import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { renderStudentLessons } from '../crm-calendar.mjs'
import { handleThemeSite } from '../theme-site.mjs'

const styles = await readFile(new URL('../crm-dashboard.css', import.meta.url), 'utf8')
const content = renderStudentLessons({name:'Practice Student'}, {upcoming:[],history:[]}, {total:0,completed:0,remaining:0,pending_fees:null}, '', false, {today:'2026-12-02',history:[],attended:0,late:0,absent:0,percentage:null}, [], {record:{},documents:{}}, '')
const server = createServer(async (req, res) => {
  try {
    if (req.url.startsWith('/fixture')) {
      res.writeHead(200, {'Content-Type':'text/html; charset=utf-8', 'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'self' https://www.youtube.com https://s.ytimg.com; media-src 'self'; frame-src https://www.youtube-nocookie.com; form-action 'self'; base-uri 'none'"}).end(`<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font:16px Arial}*{box-sizing:border-box}button{background:#a3152b;color:white;border:0;padding:12px 18px;border-radius:6px;cursor:pointer} ${styles}</style>${content}</html>`)
      return
    }
    if (await handleThemeSite(req,res)) return
    const url = new URL(req.url,'http://localhost')
    if (!/^\/(?:hazard-clips\/)?[\w.-]+$/.test(url.pathname)) {res.writeHead(404).end();return}
    const data=await readFile(new URL('../public'+url.pathname,import.meta.url))
    res.writeHead(200, {'Content-Type':url.pathname.endsWith('.mjs')?'text/javascript':url.pathname.endsWith('.webm')?'video/webm':'image/png'}).end(data)
  }catch {res.writeHead(404).end()}
})
await new Promise(resolve=>server.listen(4334,'127.0.0.1',resolve))
if (process.argv.includes('--serve-only')) {
  console.log('Isolated student portal fixture: http://127.0.0.1:4334/fixture#hazard-practice')
  await new Promise(() => {})
}
const tabs=await fetch('http://127.0.0.1:9334/json').then(r=>r.json())
const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}))
let id=0;const pending=new Map()
ws.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}})
const send=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))})
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const click=text=>evaluate(`[...document.querySelectorAll('[data-hazard-practice] button')].find(b=>b.textContent===${JSON.stringify(text)}).click()`)
const screenshot=async name=>{const {data}=await send('Page.captureScreenshot',{format:'png'});const path=join(tmpdir(),name);await writeFile(path,Buffer.from(data,'base64'));console.log(path)}
try {
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
  await send('Page.navigate',{url:'http://127.0.0.1:4334/our-services/'})
  await wait(1800)
  assert.equal(await evaluate(`document.querySelectorAll('.sms-svc-card').length`),14)
  await screenshot('sms-services-desktop.png')
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
  await screenshot('sms-services-mobile.png')
  assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'))
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
  await send('Page.navigate',{url:'http://127.0.0.1:4334/fixture#hazard-practice'})
  await wait(800)
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('#hazard-practice')).display`),'block')
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('#student-overview')).display`),'none')
  await click('Start Test 1')
  await click('Start hazard practice')
  await click('Play clip')
  await evaluate(`new Promise(resolve=>{const v=document.querySelector('video');let done=false;v.addEventListener('timeupdate',()=>{if(!done&&v.currentTime>=7.3){done=true;v.click()}});v.addEventListener('ended',resolve,{once:true})})`)
  assert.match(await evaluate(`document.querySelector('[data-hazard-practice]').innerText`),/5\/5 points/)
  await click('Next clip')
  await click('Play clip')
  await evaluate(`new Promise(resolve=>{const v=document.querySelector('video');let first=false,second=false;v.addEventListener('timeupdate',()=>{if(!first&&v.currentTime>=5.3){first=true;v.click()}if(!second&&v.currentTime>=15.3){second=true;document.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true}))}});v.addEventListener('ended',resolve,{once:true})})`)
  await click('View my result')
  assert.match(await evaluate(`document.querySelector('[data-hazard-practice]').innerText`),/Passed — 15\/15/)
  await screenshot('sms-hazard-results.png')
  await click('Review clip and scoring windows')
  await click('Play replay')
  await wait(8200)
  await screenshot('sms-hazard-replay.png')
  await evaluate(`location.hash='#student-overview'`)
  await wait(100)
  await evaluate(`location.hash='#hazard-practice'`)
  assert.match(await evaluate(`document.querySelector('[data-hazard-practice]').innerText`),/Attempt interrupted/)
  await click('Restart practice')
  await click('Play clip')
  await wait(500)
  await evaluate(`document.querySelector('video').pause()`)
  assert.match(await evaluate(`document.querySelector('[data-hazard-practice]').innerText`),/Attempt interrupted/)
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
  assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'))
  await screenshot('sms-hazard-mobile.png')
  console.log('Browser checks passed: services desktop/mobile, portal navigation, real video playback, mouse/keyboard scoring, pass result, replay, pause/navigation interruption and mobile layout.')
} finally {ws.close();await new Promise(resolve=>server.close(resolve))}
