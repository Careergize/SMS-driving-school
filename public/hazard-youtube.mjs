import { youtubeHazardClip as clip, practicePassPercent, scoreClip } from './hazard-data.mjs'

let apiPromise
function youtubeAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!apiPromise) apiPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const timeout = setTimeout(() => fail(), 20000)
    function fail() { clearTimeout(timeout); script.remove(); apiPromise = undefined; reject(Error('YouTube could not be loaded.')) }
    window.onYouTubeIframeAPIReady = () => { clearTimeout(timeout); resolve(window.YT) }
    script.src = 'https://www.youtube.com/iframe_api'
    script.onerror = fail
    document.head.append(script)
  })
  return apiPromise
}

const node = (tag, text, className) => {
  const result = document.createElement(tag)
  if (text) result.textContent = text
  if (className) result.className = className
  return result
}
const button = (text, action) => {
  const result = node('button', text)
  result.type = 'button'
  result.addEventListener('click', action)
  return result
}

export function startYoutubePractice(root, back) {
  let player, timer, readinessTimer, disposed = false, active = false, finished = false, playing = false
  let lastTime = clip.start, lastWall = 0
  const clicks = []
  const title = node('h2', clip.title)
  title.tabIndex = -1
  const status = node('p', 'Loading YouTube player…')
  status.setAttribute('role', 'status')
  const stage = node('div', undefined, 'hazard-youtube-stage')
  stage.tabIndex = 0
  stage.setAttribute('role', 'button')
  stage.setAttribute('aria-label', 'Video hazard area. Click, tap or press Space when you spot a developing hazard during playback.')
  stage.addEventListener('click', record)
  const mount = node('div')
  stage.append(mount)
  const progress = node('progress')
  progress.max = clip.duration - clip.start
  progress.value = 0
  progress.setAttribute('aria-label', 'Test 2 progress')
  const feedback = node('p', 'No clicks recorded yet.', 'hazard-click-feedback')
  feedback.setAttribute('role', 'status')
  const flags = node('div', undefined, 'hazard-flags')
  flags.setAttribute('aria-label', 'Your recorded clicks')
  const actions = node('div', undefined, 'hazard-actions')
  const start = button('Play Test 2', () => {
    if (!player || disposed || finished) return
    start.disabled = true
    player.playVideo()
    status.textContent = 'Starting playback. If autoplay is blocked, press Play in the YouTube player.'
  })
  start.disabled = true
  const detect = button('Hazard spotted', record)
  detect.disabled = true
  actions.append(start, detect, button('Choose another test', back))
  root.replaceChildren(title, node('p', 'Guided practice using the DVSA tutorial you selected. Click or tap directly on the video when a hazard develops, use “Hazard spotted”, or press Space. You will receive a score and Passed or Not passed result at the end. Pass mark: 3/5. Highlighted hazards and narration are included; this uses SMS practice timing, not an official DVSA result.'), stage, progress, feedback, flags, actions, status)
  title.focus()

  function record() {
    if (!active || !playing || finished || disposed || player.getPlayerState() !== 1) return
    const time = player.getCurrentTime()
    if (time < clip.start || time >= clip.duration) return
    clicks.push(time)
    flags.append(node('span', '⚑'))
    feedback.textContent = `Click ${clicks.length} recorded at ${(time - clip.start).toFixed(1)}s of this test.`
  }
  function stop() {
    active = false
    playing = false
    clearInterval(timer)
    clearTimeout(readinessTimer)
    detect.disabled = true
    stage.classList.remove('hazard-screen-active')
    if (player?.pauseVideo) player.pauseVideo()
  }
  function interrupted(message) {
    if (finished || disposed) return
    finished = true
    stop()
    status.textContent = message
    actions.replaceChildren(button('Restart Test 2', restart), button('Choose another test', back))
  }
  function restart() { cleanup(); startYoutubePracticeOwner() }
  // Retain one cleanup owner across retries, including pending API loads.
  let nextCleanup
  function startYoutubePracticeOwner() { nextCleanup = startYoutubePractice(root, back) }
  function complete() {
    if (finished || disposed) return
    finished = true
    stop()
    const result = scoreClip(clip, clicks)
    const passed = result.score * 100 >= result.maximum * practicePassPercent
    const heading = node('h2', `Test 2: ${passed ? 'Passed' : 'Not passed'} — ${result.score}/${result.maximum} points`, passed ? 'hazard-pass' : 'hazard-fail')
    heading.tabIndex = -1
    const summary = node('p', `Hazards detected: ${result.hazards.filter(h => h.points > 0).length}/1. Pass mark: 3/5 (60%). Guided SMS practice only. Result is not saved to your student record.`)
    const review = node('section', undefined, 'hazard-result')
    review.append(node('h3', clip.hazards[0].label), node('p', clip.hazards[0].explanation), node('p', 'SMS scoring window: 25–30 seconds into this replay (64–69 seconds in the original video). Earlier qualifying clicks earn more points; each hazard counts once.'))
    if (result.invalidReason) review.append(node('p', `${result.invalidReason} This attempt scores zero.`, 'error'))
    review.append(node('p', `Your clicks: ${clicks.map(t => (t - clip.start).toFixed(1) + 's').join(', ') || 'none'}.`))
    root.replaceChildren(heading, summary, review, button('Try Test 2 again', restart), button('Choose another test', back))
    heading.focus()
  }
  function tick() {
    if (!active || finished || disposed || !playing) return
    const current = player.getCurrentTime(), wall = performance.now()
    // Compare with real elapsed time to catch seeking without mistaking
    // buffering or a throttled background timer for video progress.
    if (current < lastTime - .5 || current - lastTime > (wall - lastWall) / 1000 + 1.5) {
      interrupted('Attempt interrupted by seeking. Restart Test 2 and watch without skipping.'); return
    }
    lastTime = current; lastWall = wall
    if (player.getPlaybackRate() !== 1) { interrupted('Use normal playback speed. Restart Test 2.'); return }
    progress.value = Math.max(0, current - clip.start)
    if (current >= clip.duration - .2) { complete(); return }
  }
  const keyboard = event => {
    if ((event.code === 'Space' || (event.code === 'Enter' && event.target === stage)) && !event.repeat && !/BUTTON|INPUT|TEXTAREA|SELECT|A|IFRAME/.test(event.target.tagName)) {
      event.preventDefault(); record()
    }
  }
  const visibility = () => { if (document.hidden && active) interrupted('Attempt interrupted when you left this tab. Restart Test 2.') }
  const navigation = () => { if (location.hash !== '#hazard-practice' && active) interrupted('Attempt interrupted when you left Hazard Practice. Restart Test 2.') }
  document.addEventListener('keydown', keyboard)
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('hashchange', navigation)

  youtubeAPI().then(YT => {
    if (disposed) return
    readinessTimer = setTimeout(() => interrupted('The YouTube video did not become ready. Check your connection or allow YouTube, then retry. No score was recorded.'), 20000)
    player = new YT.Player(mount, {
      host: 'https://www.youtube-nocookie.com', videoId: clip.youtubeId, width: '100%', height: '100%',
      playerVars: { origin: location.origin, start: clip.start, end: clip.duration, playsinline: 1, rel: 0 },
      events: {
        onReady: () => { clearTimeout(readinessTimer); if (disposed) return; start.disabled = false; status.textContent = 'Ready. Press Play Test 2, then click directly on the video when a hazard develops. Avoid rapid or rhythmic clicking. The video controls are disabled during the attempt so clicks record hazards.' },
        onStateChange: event => {
          if (disposed || finished) return
          if (event.data === 1) {
            const current = player.getCurrentTime()
            if (!active && (current < clip.start - 1 || current > clip.start + 2)) { interrupted('Restart Test 2 from the beginning without skipping.'); return }
            if (active && (current < lastTime - .5 || current - lastTime > (performance.now() - lastWall) / 1000 + 1.5)) { interrupted('Attempt interrupted by seeking. Restart Test 2 without skipping.'); return }
            active = true; playing = true; start.disabled = true; detect.disabled = false
            stage.classList.add('hazard-screen-active')
            stage.focus()
            lastTime = current; lastWall = performance.now()
            status.textContent = 'Test 2 is playing. Watch for the developing hazard.'
            clearInterval(timer); timer = setInterval(tick, 100)
          } else if (event.data === 0) {
            if (active && player.getCurrentTime() >= clip.duration - 1) complete()
            else interrupted('The video ended before the test segment completed. Retry Test 2; no score was recorded.')
          } else if (event.data === 2 && active) interrupted('Attempt paused. Restart Test 2 and watch without pausing.')
          else { playing = false; detect.disabled = true }
        },
        onPlaybackRateChange: event => { if (active && event.data !== 1) interrupted('Use normal playback speed. Restart Test 2.') },
        onError: () => interrupted('YouTube cannot play this video here. It may be unavailable or embedding may be restricted. No score was recorded. Retry or use Test 1.'),
      },
    })
  }).catch(() => { if (!disposed) interrupted('YouTube could not load. Check your connection or allow YouTube, then retry. No score was recorded.') })

  function cleanup() {
    if (disposed) return
    disposed = true
    stop()
    player?.destroy?.()
    document.removeEventListener('keydown', keyboard)
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('hashchange', navigation)
  }
  return () => { cleanup(); nextCleanup?.() }
}
