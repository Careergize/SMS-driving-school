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
  document.querySelectorAll('[data-payroll-profile]').forEach(form => {
    const person = form.elements.person
    const update = () => {
      const type = person.value.split(':')[0]
      for (const label of form.querySelectorAll('[data-salary-mode]')) {
        const applicable = label.dataset.salaryMode === (type === 'instructor' ? 'daily' : type === 'reception' ? 'monthly' : '')
        label.style.display = applicable ? '' : 'none'
        const input = label.querySelector('input')
        input.disabled = !applicable
        input.required = applicable
      }
    }
    person.addEventListener('change', update)
    update()
  })
  const form = document.querySelector('[data-payroll-payment]')
  if (form) {
    const paid = form.elements.paid_on
    const start = form.elements.period_start
    const end = form.elements.period_end
    const help = form.querySelector('[data-period-help]')
    const balanceHelp = form.querySelector('[data-balance-help]')
    const profile = form.elements.profile
    const kind = form.elements.kind
    const amount = form.elements.amount
    const month = form.elements.month.value
    let edited = false
    const validate = () => {
      end.min = start.value
      end.setCustomValidity(end.value && start.value && end.value < start.value ? 'Last day must be on or after the first day.' :
        end.value && start.value && end.value.slice(0, 7) !== start.value.slice(0, 7) ? 'Record separate payments for each month.' : '')
      const balance = profile.selectedOptions[0]?.dataset.balance
      const instructor = profile.selectedOptions[0]?.dataset.role === 'instructor'
      const rate = profile.selectedOptions[0]?.dataset.rate
      amount.readOnly = instructor && kind.value === 'salary' && !!rate
      if (amount.readOnly) amount.value = rate
      balanceHelp.textContent = kind.value === 'incentive' ? 'Incentives are extra pay and do not reduce salary.' :
        instructor ? (rate ? 'Daily salary: ' + new Intl.NumberFormat('en-IN', {style:'currency', currency:'INR'}).format(Number(rate)) : 'Set this instructor’s daily rate first.') :
        !profile.value ? 'Select a staff member to see their salary balance.' :
        start.value.slice(0, 7) !== month ? 'Select the matching salary month above to view its balance.' :
        'Salary balance left: ' + new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(balance || 0))
    }
    const suggest = () => {
      const period = defaultPaymentPeriod(paid.value)
      const instructor = profile.selectedOptions[0]?.dataset.role === 'instructor'
      if (instructor && !edited && paid.value) { start.value = paid.value; end.value = paid.value }
      else if (!edited && period) [start.value, end.value] = period
      if (!edited && !period) { start.value = ''; end.value = '' }
      help.textContent = edited ? 'Your dates were edited. Check them before recording.' : instructor ? 'Record the day this instructor earned salary.' : 'Defaults to the first and last day of the payment month.'
      validate()
    }
    paid.addEventListener('change', suggest)
    for (const field of [start, end]) field.addEventListener('change', () => { edited = true; suggest() })
    profile.addEventListener('change', () => { edited = false; amount.value = ''; suggest() })
    kind.addEventListener('change', () => { amount.value = ''; suggest() })
    start.addEventListener('change', () => {
      if (profile.selectedOptions[0]?.dataset.role === 'instructor' && kind.value === 'salary') end.value = start.value
      validate()
    })
    if (profile.selectedOptions[0]?.dataset.role === 'instructor') suggest()
    else validate()
  }
}
