/* Keep the original theme widgets; submit the demo's forms to the SMS backend. */
(() => {
  // Own mobile navigation independently of the legacy theme's widget setup.
  const header = document.getElementById('tt-header')
  header?.classList.add('sms-sticky-header')
  const menu = header?.querySelector('.tt-menu')
  const toggle = header?.querySelector('.tt-toggle-menu')
  if (menu && toggle) {
    const mobile = window.matchMedia('(max-width: 1219px)')
    menu.id ||= 'sms-main-navigation'
    toggle.setAttribute('role', 'button')
    toggle.setAttribute('tabindex', '0')
    toggle.setAttribute('aria-controls', menu.id)
    const dropdowns = [...menu.querySelectorAll('li')].map(item => {
      const submenu = item.querySelector(':scope > ul')
      const link = item.querySelector(':scope > a')
      if (!submenu || !link) return null
      submenu.id ||= `sms-submenu-${menu.querySelectorAll('ul').length}-${[...menu.querySelectorAll('li')].indexOf(item)}`
      link.setAttribute('aria-controls', submenu.id)
      return { item, submenu, link }
    }).filter(Boolean)
    const setDropdown = (dropdown, open) => {
      dropdown.item.classList.toggle('sms-dropdown-open', open)
      dropdown.link.setAttribute('aria-expanded', String(open))
      dropdown.submenu.removeAttribute('style')
    }
    dropdowns.forEach(dropdown => setDropdown(dropdown, false))
    let scrollPosition = 0
    const setOpen = open => {
      const wasOpen = menu.classList.contains('open-menu')
      if (open && !wasOpen) {
        scrollPosition = window.scrollY
        document.documentElement.classList.add('sms-nav-scroll-locked')
        document.documentElement.style.setProperty('--sms-nav-scroll-top', `-${scrollPosition}px`)
      }
      menu.classList.toggle('open-menu', open)
      toggle.classList.toggle('active', open)
      document.body.classList.toggle('open-menu', open)
      if (!open && wasOpen) {
        document.documentElement.classList.remove('sms-nav-scroll-locked')
        document.documentElement.style.removeProperty('--sms-nav-scroll-top')
        window.scrollTo(0, scrollPosition)
      }
      toggle.setAttribute('aria-expanded', String(open))
      toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu')
      menu.removeAttribute('style')
      if (!open) dropdowns.forEach(dropdown => setDropdown(dropdown, false))
    }
    setOpen(false)
    document.addEventListener('click', event => {
      if (!mobile.matches) return
      if (toggle.contains(event.target)) {
        event.preventDefault()
        event.stopImmediatePropagation()
        setOpen(!menu.classList.contains('open-menu'))
      } else if (menu.contains(event.target) && event.target.closest('a[href]')) {
        const dropdown = dropdowns.find(({ link }) => link.contains(event.target))
        if (dropdown) {
          event.preventDefault()
          event.stopImmediatePropagation()
          const open = !dropdown.item.classList.contains('sms-dropdown-open')
          dropdowns.forEach(item => setDropdown(item, item === dropdown && open))
        } else {
          setOpen(false)
        }
      } else if (!header.contains(event.target)) {
        setOpen(false)
      }
    }, true)
    toggle.addEventListener('keydown', event => {
      if (mobile.matches && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault()
        setOpen(!menu.classList.contains('open-menu'))
      }
    })
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.classList.contains('open-menu')) {
        setOpen(false)
        toggle.focus()
      }
    })
    mobile.addEventListener('change', () => setOpen(false))
  }
  const footer = document.getElementById('tt-footer')
  if (footer) {
    footer.classList.add('sms-footer')
    footer.querySelector('.tt-footer-copyright')?.parentElement.classList.add('sms-footer-bottom')
    footer.querySelectorAll('.col-logo, .col-list, .col-promo').forEach((column, index) => {
      column.classList.add('sms-footer-reveal')
      column.style.setProperty('--sms-footer-order', index)
    })

    const phoneLink = footer.querySelector('.tt-baner-01 .tel a')
    if (phoneLink) {
      const copyButton = document.createElement('button')
      copyButton.className = 'sms-footer-copy'
      copyButton.type = 'button'
      copyButton.textContent = 'Copy'
      copyButton.dataset.number = phoneLink.textContent.trim().replace(/\s+/g, ' ')
      copyButton.setAttribute('aria-label', 'Copy phone number')
      phoneLink.parentElement.append(copyButton)

      const status = document.createElement('p')
      status.className = 'sms-footer-status'
      status.setAttribute('role', 'status')
      status.setAttribute('aria-live', 'polite')
      footer.append(status)

      copyButton.addEventListener('click', async () => {
        const number = copyButton.dataset.number
        let copied = false
        if (navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(number)
            copied = true
          } catch {
            copied = false
          }
        }
        if (!copied) {
          const field = document.createElement('textarea')
          field.value = number
          field.setAttribute('readonly', '')
          field.style.position = 'fixed'
          field.style.opacity = '0'
          document.body.append(field)
          field.select()
          try {
            copied = document.execCommand('copy')
          } catch {
            copied = false
          } finally {
            field.remove()
          }
        }
        if (copied) {
          copyButton.textContent = 'Copied'
          copyButton.classList.add('is-copied')
          status.textContent = 'Phone number copied.'
          window.setTimeout(() => {
            copyButton.textContent = 'Copy'
            copyButton.classList.remove('is-copied')
          }, 1800)
        } else {
          status.textContent = `Could not copy the phone number. Please copy it manually: ${number}`
        }
      })
    }

    const backToTop = footer.querySelector('.back-to-top')
    if (backToTop) {
      backToTop.classList.add('sms-back-to-top')
      backToTop.setAttribute('role', 'button')
      backToTop.setAttribute('tabindex', '0')
      backToTop.setAttribute('aria-label', 'Back to top')
      backToTop.querySelector('span')?.remove()
      document.body.append(backToTop)
      backToTop.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          backToTop.click()
        }
      })
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    footer.classList.add('sms-footer-ready')
    if (reduceMotion || !('IntersectionObserver' in window)) {
      footer.classList.add('sms-footer-in')
    } else {
      new IntersectionObserver(([entry], observer) => {
        if (entry.isIntersecting) {
          footer.classList.add('sms-footer-in')
          observer.disconnect()
        }
      }, { threshold: 0.15 }).observe(footer)
    }

    if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      footer.addEventListener('pointermove', event => {
        const bounds = footer.getBoundingClientRect()
        footer.style.setProperty('--sms-footer-x', `${event.clientX - bounds.left}px`)
        footer.style.setProperty('--sms-footer-y', `${event.clientY - bounds.top}px`)
      })
      const logo = footer.querySelector('.widget_media_image a')
      const image = logo?.querySelector('img')
      if (logo && image) {
        logo.addEventListener('pointermove', event => {
          const bounds = logo.getBoundingClientRect()
          const x = (event.clientX - bounds.left) / bounds.width - 0.5
          const y = (event.clientY - bounds.top) / bounds.height - 0.5
          image.style.setProperty('--sms-footer-rx', `${x * 18}deg`)
          image.style.setProperty('--sms-footer-ry', `${-y * 18}deg`)
        })
        logo.addEventListener('pointerleave', () => {
          image.style.setProperty('--sms-footer-rx', '0deg')
          image.style.setProperty('--sms-footer-ry', '0deg')
        })
      }
    }
  }
  let activeModal = null
  let modalTrigger = null
  const closeModal = () => {
    if (!activeModal) return
    activeModal.classList.remove('in', 'show')
    activeModal.style.display = 'none'
    activeModal.setAttribute('aria-hidden', 'true')
    activeModal.removeAttribute('aria-modal')
    document.querySelector('.sms-modal-backdrop')?.remove()
    document.body.classList.remove('modal-open')
    activeModal = null
    modalTrigger?.focus()
  }
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-toggle="modal"]')
    if (trigger) {
      event.preventDefault()
      event.stopImmediatePropagation()
      const target = trigger.getAttribute('data-target')
      const modal = (target?.startsWith('#') && document.getElementById(target.slice(1))) || document.getElementById('ModalOrderPackage01')
      if (!modal) return
      closeModal()
      modalTrigger = trigger
      activeModal = modal
      document.body.append(modal)
      const backdrop = document.createElement('div')
      backdrop.className = 'modal-backdrop fade in show sms-modal-backdrop'
      document.body.append(backdrop)
      document.body.classList.add('modal-open')
      modal.style.display = 'block'
      modal.classList.add('in', 'show')
      modal.setAttribute('aria-hidden', 'false')
      modal.setAttribute('aria-modal', 'true')
      const title = modal.querySelector('h6')
      if (title) modal.setAttribute('aria-label', title.textContent.trim())
      modal.querySelector('.close')?.setAttribute('aria-label', 'Close dialog')
      modal.querySelector('.close')?.removeAttribute('aria-hidden')
      modal.querySelector('input:not([type="hidden"]), button, select')?.focus()
    } else if (activeModal && (event.target.closest('[data-dismiss="modal"]') || event.target === activeModal || event.target.classList.contains('sms-modal-backdrop'))) {
      event.preventDefault()
      event.stopImmediatePropagation()
      closeModal()
    }
  }, true)
  document.addEventListener('keydown', event => {
    if (!activeModal) return
    if (event.key === 'Escape') { event.preventDefault(); closeModal() }
    if (event.key === 'Tab') {
      const controls = [...activeModal.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, [tabindex="0"]')].filter(element => !element.disabled && element.getClientRects().length)
      const first = controls[0], last = controls.at(-1)
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
  })
  const aliases = {
    name: ['your-name', 'your-first-name', 'first-name', 'name', 'author'],
    phone: ['your-phone', 'your-tel', 'phone', 'day-phone'],
    email: ['your-email', 'email'],
    message: ['your-message', 'message', 'comment'],
    programme: ['menu-280', 'your-program', 'programme'],
  }
  document.querySelectorAll('form.wpcf7-form, form#commentform').forEach(form => {
    const status = document.createElement('p')
    status.className = 'sms-form-status'
    status.setAttribute('role', 'status')
    form.append(status)
    form.querySelectorAll('[aria-required="true"]').forEach(field => { field.required = true })
    form.querySelectorAll('input, select, textarea').forEach(field => {
      if (!field.getAttribute('aria-label') && !field.id && field.placeholder) field.setAttribute('aria-label', field.placeholder.replace(/\*|\.\.\./g, '').trim())
    })
    form.addEventListener('submit', async event => {
      event.preventDefault()
      if (!form.reportValidity()) return
      const fields = new FormData(form)
      const get = names => names.map(name => String(fields.get(name) || '').trim()).find(Boolean) || ''
      const payload = Object.fromEntries(Object.entries(aliases).map(([name, names]) => [name, get(names)]))
      payload.programme ||= form.closest('.modal')?.querySelector('h6')?.textContent.trim() || 'General enquiry'
      if (!payload.name || !payload.phone) {
        status.textContent = 'Please enter your name and phone number.'
        status.dataset.error = 'true'
        return
      }
      const submit = form.querySelector('[type="submit"]')
      if (submit) submit.disabled = true
      status.textContent = 'Sending…'
      delete status.dataset.error
      try {
        const response = await fetch('/api/enquiries/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        if (!response.ok) throw new Error('Enquiry delivery unavailable')
        status.textContent = 'Thank you! SMS Driving School has received your enquiry.'
        status.dataset.error = 'false'
        form.reset()
      } catch {
        status.textContent = 'Your enquiry could not be sent. Please try again, or download it to share with the school.'
        status.dataset.error = 'true'
        let download = form.querySelector('.sms-download')
        if (!download) { download = document.createElement('a'); download.className = 'sms-download'; download.textContent = 'Download enquiry'; form.append(download) }
        if (download.dataset.objectUrl) URL.revokeObjectURL(download.dataset.objectUrl)
        const url = URL.createObjectURL(new Blob(['Enquiry for SMS Driving School\n\n' + Object.entries(payload).map(([key, value]) => key + ': ' + value).join('\n')], { type: 'text/plain' }))
        download.href = url
        download.download = 'sms-driving-school-enquiry.txt'
        download.dataset.objectUrl = url
      } finally { if (submit) submit.disabled = false }
    })
  })
  // Search stays on the local blog and filters the imported article cards.
  document.querySelectorAll('form[role="search"], form.search-form').forEach(form => {
    form.addEventListener('submit', event => {
      event.preventDefault()
      const input = form.querySelector('input[type="search"], input[name="s"]')
      location.href = '/blog/?q=' + encodeURIComponent(input?.value || '')
    })
  })
  const query = new URLSearchParams(location.search).get('q')?.toLowerCase()
  if (query) document.querySelectorAll('.tt-post').forEach(post => { post.hidden = !post.textContent.toLowerCase().includes(query) })
})();

/* Play the program entrance once when the section reaches the viewport. */
(() => {
 const section = document.getElementById('our-programs');
 if (!section || !('IntersectionObserver' in window)) return;
 const observer = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) { section.classList.add('is-ready'); observer.disconnect(); }
 }, { threshold: .12 });
 observer.observe(section);
})();
