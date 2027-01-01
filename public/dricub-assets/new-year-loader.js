(() => {
  const loader = document.getElementById('sms-new-year-loader')
  if (!loader) return
  const video = loader.querySelector('video')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const start = performance.now()
  let closing = false
  let deadline
  function close() {
    if (closing) return
    closing = true
    clearTimeout(deadline)
    loader.classList.add('is-leaving')
    setTimeout(() => {
      video.pause()
      loader.remove()
    }, reduced ? 0 : 250)
  }
  function onLoaded() {
    const minimum = reduced ? 0 : 2200
    setTimeout(close, Math.max(0, minimum - (performance.now() - start)))
  }
  loader.querySelector('button').addEventListener('click', close)
  deadline = setTimeout(close, 6000)
  if (!reduced) {
    video.src = video.dataset.src
    video.muted = true
    video.play().catch(() => {}) // The poster remains visible if autoplay is unavailable.
  }
  if (document.readyState === 'complete') onLoaded()
  else window.addEventListener('load', onLoaded, { once: true })
})()
