import { mkdir, writeFile } from 'node:fs/promises'
import { drawHazardScene } from './hazard-scene.mjs'

// Start a local headless Chromium instance with --remote-debugging-port=9334.
const tabs = await fetch('http://127.0.0.1:9334/json').then(r => r.json())
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl)
await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }))
let sequence = 0
const requests = new Map()
ws.addEventListener('message', ({ data }) => { const message = JSON.parse(data); if (message.id) { const call = requests.get(message.id); requests.delete(message.id); message.error ? call.reject(Error(message.error.message)) : call.resolve(message.result) } })
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence; requests.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })) })
await mkdir(new URL('../public/hazard-clips/', import.meta.url), { recursive: true })
for (const [kind, duration] of [['pedestrian', 18], ['junction', 24]]) {
  const result = await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
    const draw = ${drawHazardScene.toString()};
    const canvas = document.createElement('canvas'); canvas.width = 960; canvas.height = 540;
    document.body.replaceChildren(canvas); const ctx = canvas.getContext('2d');
    const stream = canvas.captureStream(30); const chunks = [];
    const recorder = new MediaRecorder(stream, {mimeType:'video/webm;codecs=vp9', videoBitsPerSecond:1000000});
    const stopped = new Promise(resolve => recorder.onstop = resolve);
    recorder.ondataavailable = event => chunks.push(event.data);
    draw(ctx,0,'${kind}'); recorder.start(); const start = performance.now();
    await new Promise(resolve => { const timer = setInterval(() => { const t=(performance.now()-start)/1000; draw(ctx,Math.min(t,${duration}),'${kind}'); if(t>=${duration}){clearInterval(timer);resolve()} },1000/30) });
    recorder.stop(); await stopped; stream.getTracks().forEach(track=>track.stop());
    return await new Promise(resolve => { const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks,{type:'video/webm'})) });
  })()` })
  if (result.exceptionDetails || !result.result.value) throw Error(JSON.stringify(result.exceptionDetails))
  const data = Buffer.from(result.result.value, 'base64')
  await writeFile(new URL(`../public/hazard-clips/${kind}.webm`, import.meta.url), data)
  console.log(`${kind}.webm: ${data.length} bytes`)
}
ws.close()
