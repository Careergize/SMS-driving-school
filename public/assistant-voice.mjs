export function setupAssistantVoice(panel, { isPending, submit, browser = window, documentRoot = document }) {
  const input = panel.querySelector('#assistant-question')
  const button = panel.querySelector('.assistant-microphone')
  const language = panel.querySelector('#assistant-voice-language')
  const automatic = panel.querySelector('#assistant-voice-auto')
  const status = panel.querySelector('.assistant-voice-status')
  const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition
  let active = null
  const message = (english, malayalam) => { status.textContent = language.value === 'ml-IN' ? malayalam : english }
  const idle = () => {
    button.textContent = '🎤 Speak to Maya'
    button.setAttribute('aria-pressed', 'false')
    language.disabled = false
  }
  const cancel = () => {
    if (!active) return
    const session = active
    active = null
    session.cancelled = true
    session.recognition.abort()
    idle()
    status.textContent = ''
  }
  if (!Recognition || browser.isSecureContext === false) {
    button.disabled = true
    status.textContent = 'Voice input is unavailable in this browser. Try Chrome over HTTPS, or type your question.'
    return { cancel, setPending() {} }
  }

  button.addEventListener('click', () => {
    if (isPending()) return
    if (active) {
      active.recognition.stop()
      return
    }
    let recognition
    try { recognition = new Recognition() } catch {
      status.textContent = 'Voice input could not start. You can type your question.'
      return
    }
    const session = { recognition, text: '', cancelled: false, failed: false }
    active = session
    recognition.lang = language.value
    recognition.continuous = false
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    language.disabled = true
    button.textContent = '■ Stop listening'
    button.setAttribute('aria-pressed', 'true')
    message('Listening… Speak your request, then pause.', 'കേൾക്കുന്നു… ചോദ്യം പറഞ്ഞ ശേഷം അൽപ്പം നിർത്തുക.')
    recognition.onresult = event => {
      if (active !== session || session.cancelled) return
      const results = Array.from(event.results)
      const text = results.map(result => result[0].transcript).join(' ').trim()
      session.text = results.filter(result => result.isFinal).map(result => result[0].transcript).join(' ').trim()
      input.value = text.slice(0, 500)
    }
    recognition.onerror = event => {
      if (active !== session || session.cancelled) return
      session.failed = true
      const errors = {
        'not-allowed': 'Microphone permission was denied. Allow it in your browser to use voice, or type your question.',
        'service-not-allowed': 'Your browser has blocked speech recognition. You can type your question.',
        'audio-capture': 'No microphone is available. Connect a microphone or type your question.',
        'network': 'The speech service could not connect. Check your connection and try again, or type your question.',
        'no-speech': 'No speech was heard. Tap Speak to try again.',
        'language-not-supported': 'This speech service does not support the selected language. Try another language or type in Malayalam.',
      }
      status.textContent = errors[event.error] || 'Voice input stopped. Try again or type your question.'
    }
    recognition.onend = () => {
      if (active !== session) return
      active = null
      idle()
      if (session.cancelled || session.failed) return
      if (!session.text) {
        message('No speech was heard. Tap Speak to try again.', 'ശബ്ദം കേട്ടില്ല. വീണ്ടും ശ്രമിക്കുക.')
        return
      }
      input.value = session.text.slice(0, 500)
      if (session.text.length > 500) {
        message('Your request is too long. Shorten it to 500 characters before sending.', 'ചോദ്യം വളരെ നീണ്ടതാണ്. 500 അക്ഷരങ്ങളിൽ ഒതുക്കി അയയ്ക്കുക.')
        return
      }
      message('Review your request, then press Send.', 'ചോദ്യം പരിശോധിച്ച ശേഷം Send അമർത്തുക.')
      if (automatic.checked && panel.open && !isPending()) submit()
      else input.focus({ preventScroll: true })
    }
    try { recognition.start() } catch {
      active = null
      idle()
      status.textContent = 'Voice input could not start. Try again or type your question.'
    }
  })
  input.addEventListener('input', cancel)
  panel.addEventListener('toggle', () => { if (!panel.open) cancel() })
  documentRoot.addEventListener('visibilitychange', () => { if (documentRoot.hidden) cancel() })
  browser.addEventListener('pagehide', cancel)
  return {
    cancel,
    setPending(pending) {
      if (pending) cancel()
      button.disabled = pending
      language.disabled = pending
    },
  }
}
