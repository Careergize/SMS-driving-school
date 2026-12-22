const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]))

export function renderWinnerCards(winners) {
  return winners.filter(winner => /^[1-9]\d{0,17}$/.test(String(winner.id))
    && new RegExp(`^/api/catalog/winners/${winner.id}/photo/\\?v=[0-9.]+$`).test(winner.photo_url))
    .map((winner, index) => `<article class="sms-winners-slot"><div class="sms-winners-photo">
      <img src="${escape(winner.photo_url)}" alt="${escape(winner.name)} — Today’s winner" loading="lazy" width="800" height="1000">
      <span class="sms-winners-badge">★ &nbsp; Today’s winner</span></div>
      <div class="sms-winners-caption"><span class="sms-winners-number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
      <div><h3>${escape(winner.name)}</h3><p>${escape(winner.caption)}</p></div><span class="sms-winners-check" aria-hidden="true">✓</span></div></article>`).join('')
}

export function startWinners(section, { fetchWinners = fetch, page = document, clock = window } = {}) {
  const grid = section.querySelector('.sms-winners-grid')
  let pending = false
  let stopped = false
  let controller
  async function refresh() {
    if (pending || stopped || page.hidden) return
    pending = true
    controller = new AbortController()
    const timeout = clock.setTimeout(() => controller.abort(), 8000)
    try {
      const response = await fetchWinners('/api/catalog/winners/public/', { cache: 'no-store', signal: controller.signal })
      if (!response.ok) return
      const winners = await response.json()
      if (!Array.isArray(winners) || stopped) return
      const cards = renderWinnerCards(winners)
      grid.innerHTML = cards
      section.hidden = !cards
    } catch {
      // Keep the last successfully rendered winners when the API is temporarily unavailable.
    } finally {
      pending = false
      clock.clearTimeout(timeout)
    }
  }
  const visibility = () => { if (!page.hidden) refresh() }
  const interval = clock.setInterval(refresh, 60_000)
  const stop = () => {
    stopped = true
    controller?.abort()
    clock.clearInterval(interval)
    page.removeEventListener('visibilitychange', visibility)
  }
  page.addEventListener('visibilitychange', visibility)
  clock.addEventListener('pagehide', stop, { once: true })
  refresh()
  return { refresh, stop }
}

if (typeof document !== 'undefined') {
  const section = document.querySelector('#todays-winners')
  if (section) startWinners(section)
}
