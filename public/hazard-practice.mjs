import { hazardClips, practicePassPercent, scoreClip } from './hazard-data.mjs'
import { startYoutubePractice } from './hazard-youtube.mjs'

const root = document.querySelector('[data-hazard-practice]')
const el = (tag, text, className) => {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  if (className) node.className = className
  return node
}
const button = (text, action) => {
  const node = el('button', text)
  node.type = 'button'
  node.addEventListener('click', action)
  return node
}

if (root) {
  let results = []
  let dispose = () => {}
  function intro() {
    dispose()
    root.replaceChildren(el('h2', 'Choose your hazard test'), el('p', 'Practise spotting developing hazards. Each test has its own score and pass/fail result.'))
    const choices = el('div', undefined, 'hazard-test-choices')
    const animated = el('section', undefined, 'hazard-result')
    animated.append(el('h3', 'Test 1 — Animated road practice'), el('p', 'Two original animated clips · three hazards · pass mark 9/15'), button('Start Test 1', animatedIntro))
    const guided = el('section', undefined, 'hazard-result')
    guided.append(el('h3', 'Test 2 — Guided video practice'), el('p', 'Your selected DVSA YouTube video · one scored hazard · pass mark 3/5. Includes highlighted hazards and narration; SMS guided practice scoring.'), button('Start Test 2', () => { dispose(); dispose = startYoutubePractice(root, intro) }))
    choices.append(animated, guided)
    root.append(choices)
  }
  function animatedIntro() {
    dispose()
    root.replaceChildren(el('h2', 'See it developing. Click in time.'), el('p', 'Watch two original animated road clips. Click the video, tap “Hazard spotted”, or press Space when a hazard develops and would make you slow down or change direction.'))
    const rules = el('ul')
    for (const text of [
      'Earlier recognition earns up to 5 points per hazard. Each hazard counts once; extra clicks never add points.',
      'Three hazards across two clips. SMS practice pass mark: 60% (9 of 15 points). This is a school exercise, not an official licensing test.',
      'Avoid continuous or rhythmic clicking. Six clicks within 2 seconds, six evenly spaced clicks, or more than 24 clicks invalidate the clip.',
      'Watch each clip to the end. Pausing, leaving this section or switching tabs ends the attempt; you can restart.',
    ]) rules.append(el('li', text))
    root.append(rules, button('Start hazard practice', () => { results = []; play(0) }), button('Choose another test', intro), el('p', 'Test 1 · Animated simulations · approximately 42 seconds · no sound required', 'hazard-caption'))
  }

  function play(index, review = false) {
    dispose()
    const clip = hazardClips[index]
    const clicks = []
    let active = false, finished = false
    const heading = el('h2', `${review ? 'Review' : `Clip ${index + 1} of ${hazardClips.length}`} — ${clip.title}`)
    heading.tabIndex = -1
    const status = el('p', review ? 'Scoring windows and your clicks appear below during replay.' : 'Press Play clip when you are ready. No points are shown until the clip ends.')
    status.setAttribute('role', 'status')
    const video = el('video', undefined, 'hazard-video')
    video.src = clip.src
    video.preload = 'auto'
    video.muted = true
    video.playsInline = true
    video.disablePictureInPicture = true
    video.tabIndex = 0
    video.setAttribute('aria-label', `${clip.title}. Use Hazard spotted or Space to record a hazard.`)
    const stage = el('div', undefined, 'hazard-stage')
    stage.append(video)
    const feedback = el('p', 'No clicks recorded yet.', 'hazard-click-feedback')
    feedback.setAttribute('role', 'status')
    const flags = el('div', undefined, 'hazard-flags')
    flags.setAttribute('aria-label', 'Recorded clicks')
    const progress = el('progress')
    progress.max = clip.duration
    progress.value = 0
    progress.setAttribute('aria-label', 'Clip progress')
    const start = button(review ? 'Play replay' : 'Play clip', async () => {
      start.disabled = true
      try {
        await video.play()
        active = true
        detect.disabled = review
        status.textContent = review ? 'Replay — scoring disabled.' : 'Watch for developing hazards.'
      } catch {
        start.disabled = false
        status.textContent = 'Could not play the clip. Check your connection and try Play clip again.'
      }
    })
    const detect = button('Hazard spotted', record)
    detect.disabled = true
    function record() {
      if (!active || review || finished || video.paused || video.seeking || video.readyState < 2) return
      clicks.push(video.currentTime)
      flags.append(el('span', '⚑'))
      feedback.textContent = `Click ${clicks.length} recorded at ${video.currentTime.toFixed(1)}s`
    }
    video.addEventListener('click', record)
    function keyboard(event) {
      if (event.code === 'Space' && active && !review && !event.repeat && !/INPUT|TEXTAREA|SELECT|BUTTON|A/.test(event.target.tagName)) {
        event.preventDefault()
        record()
      }
    }
    function interrupt() {
      if (!active || finished) return
      finished = true
      active = false
      video.pause()
      detect.disabled = true
      status.textContent = 'Attempt interrupted. Restart to complete the clip without pausing or leaving the practice.'
      actions.replaceChildren(button('Restart practice', () => { results = []; play(0) }))
    }
    const visibility = () => { if (document.hidden) interrupt() }
    const navigation = () => { if (location.hash !== '#hazard-practice') interrupt() }
    document.addEventListener('keydown', keyboard)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('hashchange', navigation)
    video.addEventListener('pause', () => { if (!video.ended) interrupt() })
    video.addEventListener('ratechange', () => { if (video.playbackRate !== 1) interrupt() })
    video.addEventListener('seeking', () => { if (active) interrupt() })
    video.addEventListener('timeupdate', () => {
      const lastTime = video.currentTime
      progress.value = lastTime
      if (review) {
        const hazard = clip.hazards.find(h => lastTime >= h.start && lastTime < h.end)
        feedback.textContent = hazard ? `Scoring window: ${hazard.label} — ${Math.max(1, 5 - Math.floor((lastTime - hazard.start) / ((hazard.end - hazard.start) / 5)))} points` : 'Outside a scoring window'
      }
    })
    video.addEventListener('error', () => {
      active = false
      detect.disabled = true
      status.textContent = 'This video could not be loaded. No score has been recorded. Try reloading the practice.'
      actions.replaceChildren(button('Retry clip', () => play(index, review)), button('Back to instructions', intro))
    })
    video.addEventListener('ended', () => {
      if (finished) return
      finished = true
      active = false
      detect.disabled = true
      if (review) {
        actions.replaceChildren(button('Back to results', showResults), button('Replay again', () => play(index, true)))
        return
      }
      const result = scoreClip(clip, clicks)
      results[index] = result
      status.textContent = result.invalidReason ? `Invalid attempt — 0/${result.maximum}. ${result.invalidReason}` : `Clip complete — ${result.score}/${result.maximum} points. ${result.hazards.filter(h => h.points > 0).length}/${result.hazards.length} hazards detected.`
      actions.replaceChildren(button(index + 1 < hazardClips.length ? 'Next clip' : 'View my result', () => index + 1 < hazardClips.length ? play(index + 1) : showResults()))
    })
    const actions = el('div', undefined, 'hazard-actions')
    actions.append(start, detect, button('Restart practice', () => { results = []; play(0) }))
    root.replaceChildren(heading, status, stage, progress, feedback, flags, actions)
    if (review) {
      const list = el('ul')
      for (const hazard of results[index].hazards) list.append(el('li', `${hazard.label}: ${hazard.start}–${hazard.end}s. Your first qualifying click: ${hazard.hit === undefined ? 'none' : hazard.hit.toFixed(1) + 's'}. Score: ${hazard.points}/5. ${hazard.explanation}`))
      root.append(list, el('p', `Your clicks: ${results[index].clicks.map(t => t.toFixed(1) + 's').join(', ') || 'none'}.`))
    }
    heading.focus()
    dispose = () => {
      active = false
      video.pause()
      video.removeAttribute('src')
      video.load()
      document.removeEventListener('keydown', keyboard)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('hashchange', navigation)
    }
  }

  function showResults() {
    dispose()
    const score = results.reduce((sum, item) => sum + item.score, 0)
    const maximum = results.reduce((sum, item) => sum + item.maximum, 0)
    const passed = score * 100 >= maximum * practicePassPercent
    const title = el('h2', `${passed ? 'Passed' : 'Not passed'} — ${score}/${maximum} points`, passed ? 'hazard-pass' : 'hazard-fail')
    title.tabIndex = -1
    const detected = results.flatMap(item => item.hazards).filter(h => h.points > 0).length
    root.replaceChildren(title, el('p', `${detected} of 3 hazards detected. Pass mark: 9/15 (60%). SMS practice result only. Results are kept for this attempt and are not saved to your student record.`))
    results.forEach((result, index) => {
      const card = el('section', undefined, 'hazard-result')
      card.append(el('h3', `${hazardClips[index].title} — ${result.score}/${result.maximum}`))
      if (result.invalidReason) card.append(el('p', result.invalidReason + ' This clip scores zero.', 'error'))
      for (const hazard of result.hazards) card.append(el('p', `${hazard.label}: ${hazard.points}/5. ${hazard.explanation}`))
      card.append(button('Review clip and scoring windows', () => play(index, true)))
      root.append(card)
    })
    root.append(button('Try again', () => { results = []; play(0) }), button('Instructions', intro))
    title.focus()
  }
  intro()
}
