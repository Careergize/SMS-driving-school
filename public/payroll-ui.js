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

export function defaultPaymentPeriod(paidOn) {
  return suggestedPeriod('monthly', paidOn)
}

if (typeof document !== 'undefined') {
  const form = document.querySelector('[data-payroll-payment]')
  if (form) {
    const paid = form.elements.paid_on
    const start = form.elements.period_start
    const end = form.elements.period_end
    const help = form.querySelector('[data-period-help]')
    const balanceHelp = form.querySelector('[data-balance-help]')
    const profile = form.elements.profile
    const kind = form.elements.kind
    const month = form.elements.month.value
    let edited = false
    const validate = () => {
      end.min = start.value
      end.setCustomValidity(end.value && start.value && end.value < start.value ? 'Last day must be on or after the first day.' :
        end.value && start.value && end.value.slice(0, 7) !== start.value.slice(0, 7) ? 'Record separate payments for each month.' : '')
      const balance = profile.selectedOptions[0]?.dataset.balance
      balanceHelp.textContent = kind.value === 'incentive' ? 'Incentives are extra pay and do not reduce salary.' :
        !profile.value ? 'Select a staff member to see their salary balance.' :
        start.value.slice(0, 7) !== month ? 'Select the matching salary month above to view its balance.' :
        'Salary balance left: ' + new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(balance || 0))
    }
    const suggest = () => {
      const period = defaultPaymentPeriod(paid.value)
      if (!edited && period) [start.value, end.value] = period
      if (!edited && !period) { start.value = ''; end.value = '' }
      help.textContent = edited ? 'Your dates were edited. Check them before recording.' : 'Defaults to the first and last day of the payment month. Edit for daily or weekly payments if needed.'
      validate()
    }
    paid.addEventListener('change', suggest)
    for (const field of [start, end]) field.addEventListener('change', () => { edited = true; suggest() })
    for (const field of [profile, kind]) field.addEventListener('change', validate)
    validate()
  }
}
