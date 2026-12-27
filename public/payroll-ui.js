export function suggestedPeriod(frequency, paidOn) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn || '')) return null
  const date = new Date(paidOn + 'T00:00:00Z')
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== paidOn) return null
  const format = d => d.toISOString().slice(0, 10)
  if (frequency === 'daily') return [paidOn, paidOn]
  if (frequency === 'weekly') {
    const start = new Date(date)
    start.setUTCDate(start.getUTCDate() - 6)
    return [format(start), paidOn]
  }
  if (frequency === 'monthly') {
    const start = new Date(date)
    start.setUTCDate(1)
    const end = new Date(start)
    end.setUTCMonth(end.getUTCMonth() + 1, 0)
    return [format(start), format(end)]
  }
  return null
}

if (typeof document !== 'undefined') {
  const form = document.querySelector('[data-payroll-payment]')
  if (form) {
    const staff = form.elements.profile
    const paid = form.elements.paid_on
    const start = form.elements.period_start
    const end = form.elements.period_end
    const help = form.querySelector('[data-period-help]')
    let edited = false
    const validate = () => {
      end.min = start.value
      end.setCustomValidity(end.value && start.value && end.value < start.value ? 'Last day must be on or after the first day.' : '')
    }
    const suggest = () => {
      const frequency = staff.selectedOptions[0]?.dataset.frequency
      const period = suggestedPeriod(frequency, paid.value)
      if (!edited && period) [start.value, end.value] = period
      if (!edited && !period) { start.value = ''; end.value = '' }
      help.textContent = edited ? 'Your dates were edited. Check them before recording.' : ({
        daily: 'Suggested: the payment date only.',
        weekly: 'Suggested: seven days ending on the payment date.',
        monthly: 'Suggested: the full calendar month of the payment date.'
      }[frequency] || 'Enter the dates this payment covers.')
      validate()
    }
    staff.addEventListener('change', () => { edited = false; suggest() })
    paid.addEventListener('change', suggest)
    for (const field of [start, end]) field.addEventListener('change', () => { edited = true; suggest() })
    suggest()
  }
}
