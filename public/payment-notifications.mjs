const notice = document.querySelector('[data-payment-notice]')
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('sms-payment-reviews') : null
let refreshing = false
async function refreshPayments() {
  if (!notice || document.hidden || refreshing) return
  refreshing = true
  try {
    const response = await fetch('/payment-notifications', { cache: 'no-store' })
    if (!response.ok) return
    const { pending_count: count } = await response.json()
    if (!Number.isInteger(count) || count < 0) return
    notice.querySelector('[data-payment-count]').textContent = `${count} student payment submission${count === 1 ? '' : 's'} need review`
    notice.hidden = count === 0
  } catch { /* The next refresh will retry. */ }
  finally { refreshing = false }
}
if (new URLSearchParams(location.search).get('saved') === '1' &&
    new URLSearchParams(location.search).get('tab') === 'payment-reviews') {
  channel?.postMessage('reviewed')
}
if (channel) channel.onmessage = refreshPayments
setInterval(refreshPayments, 10000)
document.addEventListener('visibilitychange', refreshPayments)
window.addEventListener('focus', refreshPayments)
refreshPayments()
