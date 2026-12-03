import test from 'node:test'
import assert from 'node:assert/strict'
import { startYoutubePractice } from './public/hazard-youtube.mjs'

class Element {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.events = new Map(); this.attributes = {}; this.disabled = false; this.classes = new Set(); this.classList = {add: value => this.classes.add(value), remove: value => this.classes.delete(value)} }
  append(...children) { this.children.push(...children) }
  replaceChildren(...children) { this.children = children }
  setAttribute(name, value) { this.attributes[name] = value }
  addEventListener(type, action) { this.events.set(type, action) }
  removeEventListener(type, action) { if (this.events.get(type) === action) this.events.delete(type) }
  focus() {}
  click() { if (!this.disabled) this.events.get('click')?.({target:this}) }
  remove() {}
}
const all = root => [root, ...root.children.flatMap(all)]
const find = (root, text) => all(root).find(el => el.textContent === text)
const text = root => all(root).map(el => el.textContent || '').join('\n')

test('Test 2 records screen clicks, shows pass/fail, resets on retry, and cleans up', async () => {
  const saved = {document:globalThis.document,window:globalThis.window,location:globalThis.location}
  const document = new Element('document'), window = new Element('window')
  document.createElement = tag => new Element(tag)
  document.head = new Element('head')
  globalThis.document = document
  globalThis.window = window
  globalThis.location = {origin:'http://localhost',hash:'#hazard-practice'}
  const players = []
  window.YT = {Player: class {
    constructor(mount, options) { this.options=options;this.time=39;this.state=5;this.destroyed=false;players.push(this);queueMicrotask(()=>options.events.onReady()) }
    playVideo() {this.state=1;this.options.events.onStateChange({data:1})}
    pauseVideo() {this.state=2;this.options.events.onStateChange({data:2})}
    getCurrentTime() {return this.time}
    getPlayerState() {return this.state}
    getPlaybackRate() {return 1}
    destroy() {this.destroyed=true}
    finish() {this.time=72;this.state=0;this.options.events.onStateChange({data:0})}
  }}
  const root = new Element('div')
  let cleanup
  try {
    cleanup = startYoutubePractice(root,()=>{})
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(players[0].options.videoId,'SdQRkmdhwJs')
    const stage=all(root).find(el=>el.className==='hazard-youtube-stage')
    stage.click()
    assert.match(text(root),/No clicks recorded/)
    find(root,'Play Test 2').click()
    assert.ok(stage.classes.has('hazard-screen-active'))
    players[0].time=64.2
    stage.click()
    players[0].time=64.8
    stage.click()
    players[0].finish()
    assert.match(text(root),/Test 2: Passed — 5\/5/)
    assert.match(text(root),/Hazards detected: 1\/1/)
    find(root,'Try Test 2 again').click()
    await new Promise(resolve=>setImmediate(resolve))
    assert.ok(players[0].destroyed)
    find(root,'Play Test 2').click()
    players[1].finish()
    assert.match(text(root),/Test 2: Not passed — 0\/5/)
    find(root,'Try Test 2 again').click()
    await new Promise(resolve=>setImmediate(resolve))
    players[2].options.events.onError({data:153})
    assert.match(text(root),/No score was recorded/)
    assert.doesNotMatch(text(root),/Test 2: Passed|Test 2: Not passed/)
    find(root,'Restart Test 2').click()
    await new Promise(resolve=>setImmediate(resolve))
    find(root,'Play Test 2').click()
    players[3].pauseVideo()
    assert.match(text(root),/Attempt paused/)
  } finally {
    cleanup?.()
    assert.ok(players.every(player=>player.destroyed))
    assert.equal(document.events.size,0)
    assert.equal(window.events.size,0)
    Object.assign(globalThis,saved)
  }
})
