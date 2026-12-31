const eye = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>'
const eyeOff = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 3 18 18M10.6 5.1A12 12 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-3.2 4.1M6.2 6.8A20 20 0 0 0 2 12s3.5 7 10 7a12 12 0 0 0 4.2-.8M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>'
document.querySelectorAll('input[type="password"]').forEach((input, index) => {
  if (input.closest('.password-field')) return
  if (!input.id) input.id = 'password-visibility-' + index
  const label = input.closest('label')
  const field = document.createElement('span')
  field.className = 'password-field'
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'password-toggle'
  button.setAttribute('aria-controls', input.id)
  const update = () => {
    const visible = input.type === 'text'
    button.setAttribute('aria-label', visible ? 'Hide password' : 'Show password')
    button.setAttribute('aria-pressed', String(visible))
    button.title = visible ? 'Hide password' : 'Show password'
    button.innerHTML = visible ? eyeOff : eye
  }
  if (label) {
    label.htmlFor = input.id
    label.after(field)
  } else {
    input.before(field)
  }
  field.append(input, button)
  button.addEventListener('click', () => {
    input.type = input.type === 'password' ? 'text' : 'password'
    update()
  })
  update()
})
