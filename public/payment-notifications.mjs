const notice = document.querySelector('[data-payment-notice]')
async function refreshPayments() {
  if (!notice || document.hidden) return
  try {
    const response = await fetch('/payment-notifications', { cache: 'no-store' })
    if (!response.ok) return
    const { pending_count: count } = await response.json()
    if (!Number.isInteger(count) || count < 0) return
    notice.querySelector('[data-payment-count]').textContent = `${count} student payment submission${count === 1 ? '' : 's'} need review`
    notice.hidden = count === 0
  } catch { /* The next refresh will retry. */ }
}
setInterval(refreshPayments, 60000)
document.addEventListener('visibilitychange', refreshPayments)
