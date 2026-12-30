const form = document.querySelector('[data-recipient-form]')
if (form) {
  const all = form.querySelector('[data-recipient-all]')
  const search = form.querySelector('[data-recipient-search]')
  const count = form.querySelector('[data-recipient-count]')
  const options = [...form.querySelectorAll('[data-recipient-option]')]
  const boxes = options.map(option => option.querySelector('input'))
  const update = () => {
    const selected = boxes.filter(box => box.checked).length
    count.textContent = `${selected} selected`
    all.checked = !!boxes.length && selected === boxes.length
    all.indeterminate = selected > 0 && selected < boxes.length
    all.disabled = !boxes.length
  }
  all.addEventListener('change', () => { boxes.forEach(box => { box.checked = all.checked }); update() })
  boxes.forEach(box => box.addEventListener('change', update))
  search.addEventListener('input', () => {
    const query = search.value.trim().toLocaleLowerCase()
    options.forEach(option => { option.hidden = !option.textContent.toLocaleLowerCase().includes(query) })
  })
  form.addEventListener('submit', event => {
    const selected = boxes.filter(box => box.checked).length
    if (!selected) { event.preventDefault(); count.textContent = 'Select at least one student'; return }
    if (selected > 5000) { event.preventDefault(); count.textContent = 'Select up to 5,000 students per message'; return }
    if (selected > 1 && !window.confirm(`Send this notification to ${selected} students?`)) event.preventDefault()
  })
  update()
}
