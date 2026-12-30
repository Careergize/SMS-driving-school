export function matchesRecipient(branch, text, selectedBranch, query) {
  return (!selectedBranch || branch === selectedBranch) && text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
}

if (typeof document !== 'undefined') {
  const form = document.querySelector('[data-recipient-form]')
  if (form) {
    const all = form.querySelector('[data-recipient-all]')
    const branch = form.querySelector('[data-recipient-branch]')
    const search = form.querySelector('[data-recipient-search]')
    const count = form.querySelector('[data-recipient-count]')
    const summary = form.querySelector('[data-recipient-summary]')
    const everyone = form.querySelector('[data-select-everyone]')
    const clear = form.querySelector('[data-clear-recipients]')
    const options = [...form.querySelectorAll('[data-recipient-option]')].map(element => ({ element, box: element.querySelector('input') }))
    const update = () => {
      const shown = options.filter(({ element }) => !element.hidden)
      const selected = options.filter(({ box }) => box.checked).length
      const selectedShown = shown.filter(({ box }) => box.checked).length
      count.textContent = `${selected} selected`
      all.checked = !!shown.length && selectedShown === shown.length
      all.indeterminate = selectedShown > 0 && selectedShown < shown.length
      all.disabled = !shown.length
      everyone.disabled = !options.length
      clear.disabled = !selected
      summary.textContent = `${shown.length} student(s) shown${selected > selectedShown ? ` · ${selected - selectedShown} selected outside this view` : ''}`
    }
    const filter = () => {
      options.forEach(({ element }) => { element.hidden = !matchesRecipient(element.dataset.branch, element.textContent, branch.value, search.value) })
      update()
    }
    branch.addEventListener('change', filter)
    search.addEventListener('input', filter)
    all.addEventListener('change', () => { options.filter(({ element }) => !element.hidden).forEach(({ box }) => { box.checked = all.checked }); update() })
    everyone.addEventListener('click', () => { options.forEach(({ box }) => { box.checked = true }); update() })
    clear.addEventListener('click', () => { options.forEach(({ box }) => { box.checked = false }); update() })
    options.forEach(({ box }) => box.addEventListener('change', update))
    form.addEventListener('submit', event => {
      const selected = options.filter(({ box }) => box.checked).length
      if (!selected) { event.preventDefault(); count.textContent = 'Select at least one student'; return }
      if (selected > 5000) { event.preventDefault(); count.textContent = 'Select up to 5,000 students per message'; return }
      if (selected > 1 && !window.confirm(`Send this notification to ${selected} students?`)) event.preventDefault()
    })
    filter()
  }
}
