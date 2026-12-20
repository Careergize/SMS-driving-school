import test from 'node:test'
import assert from 'node:assert/strict'
import { setupAssistantVoice } from './public/assistant-voice.mjs'

class Element extends EventTarget {
  value = ''; checked = false; disabled = false; textContent = ''; open = true
  attributes = {}
  setAttribute(key, value) { this.attributes[key] = value }
  focus() {}
}
function fixture(supported = true) {
  let recognition, submitted = 0, pending = false
  class Recognition {
    constructor() { recognition = this }
    start() {}
    stop() { this.onend() }
    abort() { this.onend() }
  }
  const panel = new Element()
  const elements = Object.fromEntries(['#assistant-question', '.assistant-microphone', '#assistant-voice-language', '#assistant-voice-auto', '.assistant-voice-status'].map(key => [key, new Element()]))
  panel.querySelector = key => elements[key]
  elements['#assistant-voice-language'].value = 'ml-IN'
  const browser = new EventTarget()
  browser.isSecureContext = true
  if (supported) browser.SpeechRecognition = Recognition
  const documentRoot = new EventTarget()
  const voice = setupAssistantVoice(panel, { browser, documentRoot, isPending: () => pending, submit: () => submitted++ })
  const click = () => elements['.assistant-microphone'].dispatchEvent(new Event('click'))
  const result = (text, final = true) => {
    const value = [{ transcript: text }]
    value.isFinal = final
    recognition.onresult({ results: [value] })
  }
  return { panel, elements, click, result, voice, documentRoot, get recognition() { return recognition }, get submitted() { return submitted }, set pending(value) { pending = value } }
}

test('voice uses selected language, reviews by default and submits final speech only when opted in', () => {
  const f = fixture()
  f.click()
  assert.equal(f.recognition.lang, 'ml-IN')
  f.result('ഇന്ന് ഹാജരാകാത്തവർ ആരൊക്കെ?')
  f.recognition.onend()
  assert.equal(f.submitted, 0)
  assert.equal(f.elements['#assistant-question'].value, 'ഇന്ന് ഹാജരാകാത്തവർ ആരൊക്കെ?')
  f.elements['#assistant-voice-auto'].checked = true
  f.click()
  f.result('Show pending fees')
  f.recognition.onend()
  f.recognition.onend()
  assert.equal(f.submitted, 1)
})

test('closing, typing or hiding the page cancels speech without executing a request', () => {
  for (const mode of ['close', 'type', 'hide']) {
    const f = fixture()
    f.elements['#assistant-voice-auto'].checked = true
    f.click()
    f.result('Show pending fees')
    if (mode === 'close') { f.panel.open = false; f.panel.dispatchEvent(new Event('toggle')) }
    if (mode === 'type') f.elements['#assistant-question'].dispatchEvent(new Event('input'))
    if (mode === 'hide') { f.documentRoot.hidden = true; f.documentRoot.dispatchEvent(new Event('visibilitychange')) }
    f.recognition.onend()
    assert.equal(f.submitted, 0)
    assert.equal(f.elements['.assistant-microphone'].attributes['aria-pressed'], 'false')
  }
})

test('permission failures, interim-only results, long requests and pending queries do not auto-submit', () => {
  for (const mode of ['denied', 'interim', 'long', 'pending']) {
    const f = fixture()
    f.elements['#assistant-voice-auto'].checked = true
    f.click()
    f.result(mode === 'long' ? 'x'.repeat(501) : 'Pending fees', mode !== 'interim')
    if (mode === 'denied') f.recognition.onerror({ error: 'not-allowed' })
    if (mode === 'pending') { f.pending = true; f.voice.setPending(true) }
    f.recognition.onend()
    assert.equal(f.submitted, 0)
  }
  const f = fixture(false)
  assert.equal(f.elements['.assistant-microphone'].disabled, true)
})
