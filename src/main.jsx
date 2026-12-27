import React, { useEffect, useRef, useState } from 'react'
import { branchWhatsAppGroups } from '../branch-whatsapp.mjs'
import { createRoot } from 'react-dom/client'
import { ArrowLeft, ArrowRight, ArrowUp, BookOpen, CarFront, Check, ChevronDown, Clock, Facebook, GraduationCap, IdCard, LogIn, Mail, MapPin, Menu, MessageCircle, Phone, Plus, Route, ShieldCheck, X } from 'lucide-react'
import { courses, extras, faqs, fees, school, services } from './content'
import './styles.css'
import './dricub-theme.css'

const slides = [
  { title: 'Friendly & patient', accent: 'driving instructors.', description: 'From your first time behind the wheel to everyday driving, take it one lesson at a time with SMS Motor Driving School.' },
  { title: 'Find your pace.', accent: 'Own the road.', description: 'Explore programmes for first-time learners, returning drivers and anyone ready for more practice.' },
  { title: 'Build good habits.', accent: 'Drive for life.', description: 'Get comfortable with road signs, everyday manoeuvres and the decisions that make a safer driver.' },
]
const defaultCatalog = { courses, extras, faqs, services }

function parseCatalog(entries) {
  const entriesOf = (kind, defaults) => {
    const order = new Map(defaults.map(({ id }, index) => [id, index]))
    return entries.filter(entry => entry.kind === kind).map(({ slug, body, skills, ...entry }) => ({
      ...entry, id: slug, skills: skills.length ? skills : undefined, body: kind === 'article' ? body : undefined,
    })).sort((a, b) => (order.get(a.id) ?? defaults.length) - (order.get(b.id) ?? defaults.length))
  }
  const programmes = entriesOf('programme', courses)
  return {
    courses: programmes.length ? programmes : courses,
    services: entriesOf('service', services),
    extras: entriesOf('extra', extras),
    faqs: entries.filter(entry => entry.kind === 'faq').map(({ name, summary }) => [name, summary]),
  }
}
const footerAddress = 'First floor, Thankom Towers, TC 82/1095, Pattoor - Vanchiyoor Rd, Vanchiyoor, Thiruvananthapuram, Keralam 695035'
const blogPage = '/blog/'
const aboutPage = '/about/'
const instagramProfile = 'https://www.instagram.com/smsmotordrivingschool/'
const whatsappEnquiryUrl = 'https://wa.me/919745824345?text=' + encodeURIComponent('Hi SMS Motor Driving School, I’d like to enquire about driving lessons.')
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
})
const featuredProgrammes = [
  { id: 'super-learner', imagePosition: 'left' },
  { id: 'extended', imagePosition: 'center' },
  { id: 'learner', imagePosition: 'right' },
]

function Heading({ eyebrow, title, children }) {
  return <header className="section-heading"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{children && <p>{children}</p>}</header>
}

function StatCounter({ value, suffix, decimals = 0 }) {
  const counter = useRef(null)
  const [displayValue, setDisplayValue] = useState(value)

  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const start = performance.now()
      setDisplayValue(0)

      function tick(now) {
        const progress = Math.min((now - start) / 1400, 1)
        setDisplayValue(value * (1 - (1 - progress) ** 2))
        if (progress < 1) frame = requestAnimationFrame(tick)
      }

      frame = requestAnimationFrame(tick)
    }, { threshold: 0.25 })
    observer.observe(counter.current)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [value])

  const finalValue = value.toFixed(decimals) + suffix
  return <strong ref={counter} className="stat-counter">
    <span className="sr-only">{finalValue}</span>
    <span className="stat-counter-size" aria-hidden="true">{finalValue}</span>
    <span aria-hidden="true">{displayValue.toFixed(decimals)}{suffix}</span>
  </strong>
}

const studentReviews = [
  { name: 'Sowmya S M', date: '26 May 2025', summary: 'Sowmya credited Saju and Sanoj for their patient instruction and said she finished the course feeling confident behind the wheel.' },
  { name: 'Navaneeth Sm', date: '10 Dec 2024', summary: 'Navaneeth appreciated the breadth of the driving lessons and the service from instructors he felt he could trust.' },
  { name: 'Shajila Nikhil', date: '12 Aug 2024', summary: 'Shajila found the staff helpful, the cars easy to drive and well maintained, and the training location easy to reach.' },
]
const reviewSource = 'https://www.justdial.com/Thiruvananthapuram/SMS-Motor-Driving-School-Near-Canara-Bank-Pattoor-Pattoor/0471PX471-X471-170916114525-A3S1_BZDET/reviews'

function StudentReviews() {
  return <section id="reviews" className="section wrap" aria-labelledby="reviews-title">
    <Heading eyebrow="Testimonials" title={<span id="reviews-title">What Our Students Say</span>}/>
    <div className="testimonial-overview">
      <strong>4.9 <span aria-hidden="true">★</span><span className="sr-only"> out of 5</span></strong>
      <span>1,892 ratings on Justdial</span>
      <a className="text-link" href={reviewSource}>Read all reviews <ArrowRight size={16} aria-hidden="true"/></a>
    </div>
    <div className="testimonial-window">
      <div className="testimonial-track">
        {[false, true].map(copy => <div className="testimonial-group" key={String(copy)} aria-hidden={copy || undefined}>
          {studentReviews.map(({ name, date, summary }) => <article className="card testimonial-card" key={name}>
            <header>
              <span className="testimonial-initials" aria-hidden="true">{name.split(' ').slice(0, 2).map(part => part[0]).join('')}</span>
              <div><h3>{name}</h3><small>{date} · Justdial</small></div>
            </header>
            <p>{summary}</p>
            <small>Review summary</small>
          </article>)}
        </div>)}
      </div>
    </div>
  </section>
}

function AboutPage() {
  return <>
    <section className="wrap section about grid gap-10 lg:grid-cols-2 lg:items-center">
      <div className="about-page-heading">
        <span className="eyebrow">Pattoor, Thiruvananthapuram</span>
        <h1>About SMS Motor Driving School</h1>
        <p>We offer car and two-wheeler training in Trivandrum. Whether you’re taking your first lesson or getting comfortable behind the wheel again, our programmes help you practise the skills you’ll use on the road.</p>
        <a className="button mt-5" href="/#courses">Explore programmes <ArrowRight size={17} aria-hidden="true"/></a>
      </div>
      <img className="about-page-photo" src="/about-driving.webp" alt=""/>
    </section>
    <section className="wrap section">
      <Heading eyebrow="Training at SMS" title="What you can learn"/>
      <div className="grid gap-5 md:grid-cols-3">
        <article className="card"><h3>Car driving</h3><p>Practise starting, stopping, steering, parking and driving in traffic through our light motor vehicle programmes.</p></article>
        <article className="card"><h3>Two-wheeler training</h3><p>Learn balance, low-speed control and safe braking on a geared motorcycle or an automatic scooter.</p></article>
        <article className="card"><h3>Learner’s licence</h3><p>Ask us about learner’s licence registration and preparing for your driving test.</p></article>
      </div>
    </section>
    <section className="wrap section">
      <Heading eyebrow="Visit us" title="Find SMS in Trivandrum">{footerAddress}</Heading>
      <div className="flex flex-wrap gap-4">
        <a className="button" href="/#contact">Enquire about lessons <ArrowRight size={17} aria-hidden="true"/></a>
        <a className="button secondary" href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(footerAddress)}>Get directions</a>
        <a className="button secondary" href={instagramProfile}>Follow us on Instagram</a>
      </div>
    </section>
  </>
}

function App({ showBlog, showAbout, showRegistration }) {
  const pageLink = id => ({ blog: blogPage, about: aboutPage })[id] ?? ((showBlog || showAbout || showRegistration ? '/#' : '#') + id)
  const [catalog, setCatalog] = useState(defaultCatalog)
  const { courses, extras, faqs, services } = catalog
  const offerings = [...courses, ...services, ...extras]
  const nav = [
    ['Home', 'home'], ['About', 'about'], ['Services', 'services', services],
    ['Courses', 'courses', courses], ['Blog', 'blog'], ['New Cars', 'cars'],
    ['Tours', 'tours'], ['Contact', 'contact'],
  ]

  useEffect(() => {
    if (!school.catalogEndpoint) return
    const controller = new AbortController()
    async function loadCatalog() {
      try {
        const response = await fetch(school.catalogEndpoint, { signal: controller.signal })
        if (response.ok) setCatalog(parseCatalog(await response.json()))
      } catch {
        // Keep the bundled catalogue available if the local API is offline.
      }
    }
    loadCatalog()
    return () => controller.abort()
  }, [])

  const [slide, setSlide] = useState(0)
  const [menu, setMenu] = useState(false)
  const [dropdown, setDropdown] = useState('')
  const [detail, setDetail] = useState(null)
  const [selected, setSelected] = useState('')
  const dialog = useRef(null)

  useEffect(() => {
    if (detail && !dialog.current.open) dialog.current.showModal()
  }, [detail])

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('has-entered')
        observer.unobserve(entry.target)
      }
    })

    const targets = document.querySelectorAll([
      '.benefits > div', '.about-image', '.about > div:last-child',
      'main .section-heading:not(.about .section-heading)', 'main .programme-card',
      'main .card', '#pricing .button', '.rto-banner-inner > *',
      '.rto-highlights li', '.faq details', '.contact-links', '.enquiry',
      '.footer-content > *', '.copyright',
    ].join(', '))

    targets.forEach(target => observer.observe(target))
    return () => observer.disconnect()
  }, [])

  function advance(step) {
    setSlide(current => (current + step + slides.length) % slides.length)
  }

  function enquire(id = '') {
    if (dialog.current.open) dialog.current.close()
    setSelected(id)
    window.location.hash = 'contact'
    document.getElementById('contact').scrollIntoView()
  }

  function closeMenu() {
    setMenu(false)
    setDropdown('')
  }

  if (showRegistration) return <main id="main" className="registration-app">
    <header className="registration-mobile-header">
      <a href="/login" aria-label="Back to sign in"><ArrowLeft size={21}/></a>
      <a className="registration-mobile-brand" href="/"><img src="/sms-logo.jpg" alt=""/><span>SMS <small>Driving School</small></span></a>
      <span className="registration-secure"><ShieldCheck size={20}/><span className="sr-only">Student registration</span></span>
    </header>
    <section className="section contact registration-page">
        <div className="wrap grid gap-9 lg:grid-cols-[1fr_1.25fr]">
          <div>
            <h1>Student registration</h1>
            <p>You must be at least 18 years old to register. Choose a driving course and share your contact details. Our staff will contact you to confirm your enrolment.</p>
            <a href="/login">Back to sign in</a>
            <div className="registration-quick-links">
              <h2>Quick links</h2>
              <a className="button" href="https://parivahan.gov.in/en/content/license-registration-details-page" target="_blank" rel="noopener noreferrer">Click here for Parivahan registration</a>
            </div>
          </div>
          <EnquiryForm selected={selected} setSelected={setSelected} offerings={courses} registration/>
        </div>
      </section>
      <nav className="registration-mobile-nav" aria-label="Registration navigation">
        <a href="/"><CarFront size={21}/>Home</a>
        <a href="/register" aria-current="page"><IdCard size={21}/>Register</a>
        <a href="/student-login"><GraduationCap size={21}/>Student login</a>
      </nav>
    </main>

  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header id="home">
      <div className="topbar"><div className="wrap flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <span><CarFront size={15} /> SMS Motor Driving School</span>
          {school.hours && <span><Clock size={15} /> {school.hours}</span>}
          {school.address && <span className="max-sm:hidden"><MapPin size={15} /> {school.address}</span>}
        </div>
        {school.email ? <a href={'mailto:' + school.email}><Mail size={15} /> {school.email}</a> : <a href={pageLink('contact')}><MessageCircle size={15} /> Enquiries</a>}
      </div></div>
      <div className="wrap navrow">
        <a className="brand" href={pageLink('home')} onClick={closeMenu}><img src="/sms-logo.jpg" alt=""/><span><strong>SMS</strong><small>MOTOR DRIVING SCHOOL</small></span></a>
        <button className="menu-toggle" aria-expanded={menu} aria-controls="primary" aria-label={menu ? 'Close navigation' : 'Open navigation'} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        <nav id="primary" className={menu ? 'nav open' : 'nav'} aria-label="Main navigation" onKeyDown={event => { if (event.key === 'Escape' && dropdown) { document.getElementById('toggle-' + dropdown)?.focus(); setDropdown('') } }}>
          {nav.map(([label, id, items]) => <div className="nav-item" key={id}>
            <a href={pageLink(id)} onClick={closeMenu}>{label}</a>
            {items && <><button id={'toggle-' + id} className="nav-chevron" aria-label={label + ' options'} aria-expanded={dropdown === id} aria-controls={'menu-' + id} onClick={() => setDropdown(dropdown === id ? '' : id)}><ChevronDown size={14}/></button>
            {dropdown === id && <div id={'menu-' + id} className="dropdown">{items.map(item => <button key={item.id} onClick={() => { closeMenu(); setDetail(item) }}>{item.name}</button>)}</div>}</>}
          </div>)}
          <a className="button nav-login" href="/login" onClick={closeMenu}><LogIn size={18} aria-hidden="true"/>Login</a>
        </nav>
        <a className="button nav-cta" href={pageLink('contact')}>Book a lesson <ArrowRight size={17}/></a>
      </div>
    </header>

    <main id="main">
      {showRegistration ? <section className="section contact registration-page">
        <div className="wrap grid gap-9 lg:grid-cols-[1fr_1.25fr]">
          <div>
            <h1>Student registration</h1>
            <p>You must be at least 18 years old to register. Choose a driving course and share your contact details. Our staff will contact you to confirm your enrolment.</p>
            <a href="/login">Back to sign in</a>
            <div className="registration-quick-links">
              <h2>Quick links</h2>
              <a className="button" href="https://parivahan.gov.in/en/content/license-registration-details-page" target="_blank" rel="noopener noreferrer">Click here for Parivahan registration</a>
            </div>
          </div>
          <EnquiryForm selected={selected} setSelected={setSelected} offerings={courses} registration/>
        </div>
      </section> : showAbout ? <AboutPage/> : showBlog ? <section className="wrap section text-center">
        <h1>Coming soon</h1>
      </section> : <>
      <section className="hero" aria-label="Driving school highlights">
        <div className="wrap hero-inner">
          <div className="hero-copy" key={slide} aria-live="polite">
            <span className="eyebrow">Smart drivers start here</span>
            <h1>{slides[slide].title}<br/><em>{slides[slide].accent}</em></h1>
            <p>{slides[slide].description}</p>
            <div className="flex flex-wrap items-center gap-5"><a href="#courses" className="button">Explore courses</a><a className="hero-link" href={pageLink('contact')}>Get in touch</a></div>
          </div>
          <div className="carousel">
            <div className="flex items-center gap-2">{slides.map((item, index) => <button key={item.title} className={'dot ' + (slide === index ? 'active' : '')} aria-label={'Show slide ' + (index + 1)} aria-pressed={slide === index} onClick={() => setSlide(index)} />)}</div>
            <div className="flex gap-2"><button aria-label="Previous slide" onClick={() => advance(-1)}><ArrowLeft size={19}/></button><button aria-label="Next slide" onClick={() => advance(1)}><ArrowRight size={19}/></button></div>
          </div>
        </div>
      </section>

      <div className="benefits-band"><div className="wrap benefits">
        {[[CarFront, 'Practical driving', 'Get comfortable behind the wheel'], [GraduationCap, 'Learn at your pace', 'Programmes for different skill levels'], [IdCard, 'Licence guidance', 'Get help planning your next step']].map(([Icon, title, caption]) => <div key={title}><span className="tile-icon"><Icon size={25}/></span><div><strong>{title}</strong><p>{caption}</p></div></div>)}
      </div></div>

      <section id="about" className="wrap section about grid gap-10 lg:grid-cols-2 lg:items-center">
        <div className="about-image"><img src="/about-driving.webp" alt="A learner practising with a driving instructor" loading="lazy"/><span><Route size={24}/> The road starts here</span></div>
        <div><Heading eyebrow="About SMS" title="From first lesson to everyday driving">Learn what to do before you move off, how to handle the car in traffic, and how to practise the manoeuvres you’ll use every day.</Heading>
          <ul className="checklist"><li><Check size={18}/> Step-by-step practice for beginners</li><li><Check size={18}/> Focused lessons for returning drivers</li><li><Check size={18}/> Road awareness and safer driving habits</li></ul>
          <a href={aboutPage} className="text-link">More about SMS <ArrowRight size={17}/></a>
        </div>
      </section>

      <section className="lesson-banner" aria-label="Book driving lessons"><div className="wrap lesson-banner-inner">
        <div><h2>Schedule your driving lessons with us!</h2><p>Find your programme. Meet your instructor. Get ready for the road.</p></div>
        <a href="tel:+919745824345"><Phone size={28} aria-hidden="true"/><span><small>Call to book a lesson</small>97458 24345</span></a>
      </div></section>

      <section id="courses" className="section programmes" aria-labelledby="programmes-title"><div className="wrap">
        <Heading eyebrow="Our Programmes" title={<span id="programmes-title">Choose the Programme That Matches Your Pace</span>}/>
        <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">{featuredProgrammes.map(({ id, imagePosition }) => {
          const course = courses.find(item => item.id === id)
          if (!course) return null
          return <article className="programme-card" key={id}>
            <div className="programme-photo" aria-hidden="true"><div style={{ backgroundPosition: imagePosition + ' center' }}/></div>
            <div className="programme-copy"><h3>{course.name}</h3><p>{course.summary}</p></div>
            <div className="programme-action">
              <button aria-label={'Read more about ' + course.name} onClick={() => setDetail(course)}>Read More <Plus size={17}/></button>
            </div>
          </article>
        })}</div>
      </div></section>

      <section id="pricing" className="section programmes course-pricing" aria-labelledby="pricing-title"><div className="wrap">
        <Heading eyebrow="Pricing" title={<span id="pricing-title">Driving School Fees</span>}/>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {fees.map(({ label, description, amount, image }) => <article className="card price-card" key={label}>
            <div className="fee-photo"><img src={image} alt="" loading="lazy" decoding="async"/></div>
            <h3>{label}</h3>
            <p>{description}</p>
            <div className="price-badge"><strong>{rupees.format(amount)}</strong></div>
          </article>)}
        </div>
        <button className="button mt-5" onClick={() => enquire()}>Enquire <ArrowRight size={17}/></button>
      </div></section>

      <section className="rto-banner" aria-labelledby="rto-title">
        <div className="rto-banner-backdrop dark">
          <div className="wrap rto-banner-inner">
            <h2 id="rto-title">Most of Our Students Clear the RTO Test on Their First Attempt</h2>
            <a className="button" href={pageLink('contact')}>Start Learning <ArrowRight size={17} aria-hidden="true"/></a>
          </div>
        </div>
        <ul className="wrap rto-highlights">
          {[
            [GraduationCap, 10000, '+', 'Students Enrolled'],
            [BookOpen, 7000, '+', 'Classes Completed'],
            [ShieldCheck, 4.9, '★', 'Justdial Rating', 1],
            [IdCard, 4, '+', 'RTO-Certified Instructors'],
          ].map(([Icon, value, suffix, label, decimals]) => <li key={label}>
            <span className="rto-highlight-icon"><Icon size={38} strokeWidth={1.5} aria-hidden="true"/></span>
            <div className="rto-highlight-copy"><StatCounter value={value} suffix={suffix} decimals={decimals}/><span>{label}</span></div>
          </li>)}
        </ul>
      </section>

      <section id="services" className="section wrap">
        <Heading eyebrow="Our services" title="Build skills beyond the basics" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{services.map((item, index) => {
          const Icon = [IdCard, CarFront, ShieldCheck, BookOpen][index % 4]
          return <article className="card" key={item.id}><span className="tile-icon"><Icon size={24}/></span><h3>{item.name}</h3><p>{item.summary}</p><button className="text-link mt-5" onClick={() => setDetail(item)}>Learn more <ArrowRight size={16}/></button></article>
        })}</div>
      </section>

      <section className="wrap section grid gap-6 md:grid-cols-2" aria-label="Car and travel enquiries">{extras.map((item, index) => <article className="card extras" id={item.id} key={item.id}>
        <span className="tile-icon">{index === 0 ? <CarFront size={25}/> : <Route size={25}/>}</span><h3>{item.name}</h3><p>{item.summary}</p>
        <div className="card-actions"><button className="text-link" onClick={() => setDetail(item)}>See options <ArrowRight size={16}/></button><button className="button small secondary" onClick={() => enquire(item.id)}>Enquire</button></div>
      </article>)}</section>

      <StudentReviews/>

      <section id="faq" className="section tinted"><div className="wrap grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <Heading eyebrow="Good to know" title="Frequently asked questions">Find out what to expect before you book your first lesson.</Heading>
        <div className="faq">{faqs.map(([question, answer]) => <details name="sms-faq" key={question}><summary>{question}<ChevronDown size={19}/></summary><p>{answer}</p></details>)}</div>
      </div></section>

      <section id="contact" className="section contact"><div className="wrap grid gap-9 lg:grid-cols-[1fr_1.25fr]">
        <div><Heading eyebrow="Talk to us" title="Take the first step">Tell us which programme you’re interested in and when you’d like to start.</Heading>
          <div className="contact-links">
            {school.phone && <a href={'tel:' + school.phone}><Phone size={18}/>{school.phone}</a>}
            {school.email && <a href={'mailto:' + school.email}><Mail size={18}/>{school.email}</a>}
            {school.whatsapp && <a href={'https://wa.me/' + school.whatsapp}><MessageCircle size={18}/> WhatsApp SMS</a>}
            {school.address && <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(school.address)}><MapPin size={18}/>{school.address}</a>}
            {school.hours && <span><Clock size={18}/>{school.hours}</span>}
          </div>
        </div>
        <EnquiryForm selected={selected} setSelected={setSelected} offerings={offerings}/>
      </div></section>
      </>}
    </main>

    <footer className="dark"><div className="wrap footer-content">
      <a className="brand" href={pageLink('home')}><img src="/sms-logo.jpg" alt=""/><span><strong>SMS</strong><small>MOTOR DRIVING SCHOOL</small></span></a>
      <nav aria-label="Footer navigation" className="flex flex-wrap gap-5">{[['About', 'about'], ['Courses', 'courses'], ['FAQs', 'faq'], ['Blog', 'blog'], ['Contact', 'contact']].map(([label, id]) => <a key={id} href={pageLink(id)}>{label}</a>)}</nav>
      <address className="footer-contact">
        <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(footerAddress)}><MapPin size={17} aria-hidden="true"/>{footerAddress}</a>
        <a href="tel:+919745824345"><Phone size={17} aria-hidden="true"/>9745824345</a>
        <a href="https://www.facebook.com/p/SMS-Driving-school-Trivandrum-100054573483960/" target="_blank" rel="noopener noreferrer"><Facebook size={17} aria-hidden="true"/>Follow us on Facebook</a>
      </address>
      <a className="back-top" href={pageLink('home')} aria-label="Back to top"><ArrowUp size={21}/></a>
    </div><div className="wrap copyright">© {new Date().getFullYear()} SMS Motor Driving School · Powered by Careergize LLP</div></footer>

    <a className="whatsapp-enquiry" href={whatsappEnquiryUrl} target="_blank" rel="noopener noreferrer" aria-label="Enquire on WhatsApp">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21.5 11.8a9.5 9.5 0 0 1-14.1 8.3L2.5 21.5l1.4-4.8a9.5 9.5 0 1 1 17.6-4.9Z"/>
        <path fill="currentColor" stroke="none" d="M8.6 6.8c.3 0 .5.1.6.4l1 2.2c.1.3 0 .5-.2.7l-.7.8c.8 1.6 2 2.7 3.6 3.4l.8-1c.2-.2.4-.3.7-.2l2.2 1c.3.1.4.3.4.6 0 1.2-1 2-2.2 2-3.1 0-7.8-3.8-8.2-7.2-.2-1.3.7-2.7 2-2.7Z"/>
      </svg>
      <span>WhatsApp enquiry</span>
    </a>

    <dialog ref={dialog} onClose={() => setDetail(null)} aria-labelledby="detail-title">
      {detail && <div className="dialog-body"><button className="dialog-close" aria-label="Close details" onClick={() => dialog.current.close()}><X size={24}/></button>
        <Heading eyebrow={detail.body ? 'The driving journal' : detail.label || 'SMS Motor Driving School'} title={<span id="detail-title">{detail.name}</span>}>{detail.summary}</Heading>
        {detail.skills && <ul className="checklist">{detail.skills.map(skill => <li key={skill}><Check size={18}/>{skill}</li>)}</ul>}
        {detail.body ? detail.body.map(paragraph => <p key={paragraph}>{paragraph}</p>) : <button className="button mt-4" onClick={() => enquire(detail.id)}>Enquire now <ArrowRight size={17}/></button>}
      </div>}
    </dialog>
  </>
}

const registrationPrefix = 'Student registration request\n\n'
const registrationBirthDateLabel = 'Date of birth: '
const parivahanApplicationLabel = 'Parivahan application number: '

function EnquiryForm({ selected, setSelected, offerings, registration = false }) {
  const registrationCourseGroups = [
    { label: '4 Wheeler (LMV)', courses: offerings.filter(course => course.id !== 'two-wheeler').map(course => ({
      id: course.id, label: course.name, programme: `4 Wheeler: ${course.name}`,
    })) },
    { label: '2 Wheeler', courses: [
      { id: 'two-wheeler-gear', label: 'With Gear (MCWG)', programme: '2 Wheeler: With Gear (MCWG)' },
      { id: 'two-wheeler-auto', label: 'Without Gear (MCWOG)', programme: '2 Wheeler: Without Gear (MCWOG)' },
    ] },
  ]
  const registrationCourses = registrationCourseGroups.flatMap(group => group.courses)
  const [selectedCourses, setSelectedCourses] = useState(() => selected ? [selected] : [])
  const [registrationBranches, setRegistrationBranches] = useState(branchWhatsAppGroups)
  useEffect(() => {
    if (!registration) return
    const controller = new AbortController()
    fetch('/api/branches/public/', { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('Branches unavailable')
      return response.json()
    }).then(branches => { if (Array.isArray(branches) && branches.length) setRegistrationBranches(branches.filter(branch => branch.is_active !== false)) }).catch(() => {})
    return () => controller.abort()
  }, [registration])
  const [status, setStatus] = useState('')
  const [sending, setSending] = useState(false)
  const [draft, setDraft] = useState('')
  const [parivahanApplication, setParivahanApplication] = useState('')
  const [pdfStatus, setPdfStatus] = useState('')
  const [readingPdf, setReadingPdf] = useState(false)
  const enquiryForm = useRef(null)
  const pdfDialog = useRef(null)
  const registrationSuccessDialog = useRef(null)
  const canSend = Boolean(school.endpoint || school.whatsapp || school.email)
  const today = new Date()
  const cutoffYear = today.getFullYear() - 18
  const cutoffDay = Math.min(today.getDate(), new Date(cutoffYear, today.getMonth() + 1, 0).getDate())
  const latestBirthDate = [cutoffYear, String(today.getMonth() + 1).padStart(2, '0'), String(cutoffDay).padStart(2, '0')].join('-')
  const maxNotes = 2000 - (registration ? registrationPrefix.length + registrationBirthDateLabel.length + 14 + parivahanApplicationLabel.length + 40 + 160 : 0)

  async function importParivahan(event) {
    event.preventDefault()
    const file = new FormData(event.currentTarget).get('parivahanPdf')
    if (!file?.size || file.size > 5 * 1024 * 1024 || !/\.pdf$/i.test(file.name)) {
      setPdfStatus('Choose a PDF file up to 5 MB.')
      return
    }
    setPdfStatus('')
    setReadingPdf(true)
    try {
      const { readParivahanPdf } = await import('./parivahan-pdf.mjs')
      const details = await readParivahanPdf(file)
      if (!details) {
        setPdfStatus('We could not find the applicant’s name and date of birth. Use the original Parivahan PDF or enter your details manually.')
        return
      }
      for (const field of ['name', 'birthDate', 'phone', 'email']) {
        if (details[field]) enquiryForm.current.elements.namedItem(field).value = details[field]
      }
      setParivahanApplication(details.application)
      pdfDialog.current.close()
      setStatus(details.birthDate > latestBirthDate
        ? 'Details imported. You must be at least 18 to register.'
        : 'Details imported. Review them, complete any missing fields, and submit your registration.')
    } catch {
      setPdfStatus('This PDF could not be read. Use the original, unlocked Parivahan PDF or enter your details manually.')
    } finally {
      setReadingPdf(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (registration) {
      const selectedIds = new FormData(event.currentTarget).getAll('programme')
      if (!selectedIds.length) {
        setStatus('Choose at least one driving course to continue.')
        return
      }
      data.programme = registrationCourses.filter(course => selectedIds.includes(course.id)).map(course => course.programme).join('; ')
    } else {
      data.programme = offerings.find(item => item.id === data.programme)?.name || 'General enquiry'
    }
    if (registration) {
      const chosenBranch = registrationBranches.find(branch => branch.code === data.branch)
      if (!chosenBranch) { setStatus('Choose your branch before registering.'); return }
      const registrationNotes = [`Preferred branch: ${chosenBranch.name} (${chosenBranch.code})`, parivahanApplication && parivahanApplicationLabel + parivahanApplication, data.message.trim()].filter(Boolean)
      data.message = [registrationPrefix + registrationBirthDateLabel + data.birthDate, ...registrationNotes].join('\n\n')
      delete data.birthDate
      delete data.branch
    }
    const message = [registration ? 'Student registration for SMS Motor Driving School' : 'Enquiry for SMS Motor Driving School', '', ...Object.entries(data).map(([key, value]) => key[0].toUpperCase() + key.slice(1) + ': ' + value)].join('\n')
    setStatus('')
    if (!school.endpoint) {
      if (school.whatsapp) window.location.href = 'https://wa.me/' + school.whatsapp + '?text=' + encodeURIComponent(message)
      else if (school.email) window.location.href = 'mailto:' + school.email + '?subject=' + encodeURIComponent(data.programme) + '&body=' + encodeURIComponent(message)
      else {
        setDraft(message)
        setStatus('Your draft is ready. Download it to keep a copy.')
      }
      return
    }
    setSending(true)
    try {
      const response = await fetch(school.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      if (!response.ok) throw new Error('Enquiry failed')
      if (registration) registrationSuccessDialog.current.showModal()
      else setStatus('Your enquiry was sent to SMS Motor Driving School.')
    } catch {
      setStatus(registration ? 'Your registration request could not be sent. Please try again.' : 'Your enquiry could not be sent. Please try again.')
    } finally {
      setSending(false)
    }
  }

  function downloadDraft() {
    const url = URL.createObjectURL(new Blob([draft], { type: 'text/plain' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'sms-driving-enquiry.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <><form className="enquiry" ref={enquiryForm} onSubmit={submit}>
    <div className="grid gap-4 sm:grid-cols-2">
      <label>Full name<input name="name" autoComplete="name" required maxLength={120} placeholder="Your name"/></label>
      {registration && <label>Your branch<select name="branch" required defaultValue=""><option value="" disabled>Choose your branch</option>{registrationBranches.map(branch => <option key={branch.code} value={branch.code}>{branch.name}</option>)}</select></label>}
      {registration && <label>Date of birth<input name="birthDate" type="date" autoComplete="bday" min="0001-01-01" max={latestBirthDate} required/></label>}
      <label>Phone number<input name="phone" type="tel" autoComplete="tel" required minLength={7} maxLength={25} placeholder="Your phone number"/></label>
      <label>Email address<input name="email" type="email" autoComplete="email" maxLength={160} placeholder="Your email address"/></label>
      {!registration && <label>I'm interested in<select name="programme" value={selected} onChange={event => setSelected(event.target.value)}><option value="">General enquiry</option>{offerings.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
    </div>
    {registration && <fieldset className="registration-courses" aria-describedby="registration-course-help">
      <legend>Driving courses</legend>
      <p id="registration-course-help" className="form-note">Choose one or more courses. You can select both 4 wheeler and 2 wheeler training.</p>
      <div className="registration-course-groups">
        {registrationCourseGroups.map(group => <section className="registration-course-group" key={group.label} aria-label={group.label}>
          <h3>{group.label}</h3>
          {group.courses.map(course => <label className="registration-course-option" key={course.id}>
            <input type="checkbox" name="programme" value={course.id} checked={selectedCourses.includes(course.id)} onChange={event => setSelectedCourses(current => event.target.checked ? [...current, course.id] : current.filter(id => id !== course.id))}/>
            <span>{course.label}</span>
          </label>)}
        </section>)}
      </div>
    </fieldset>}
    {parivahanApplication && <p className="form-note">Parivahan application number: <strong>{parivahanApplication}</strong>{' '}<button type="button" className="text-link" onClick={() => setParivahanApplication('')}>Remove</button></p>}
    <label>Message<textarea name="message" rows="4" maxLength={maxNotes} placeholder="Preferred dates, driving experience or any questions"/></label>
    {!canSend && <p className="form-note">Online enquiries are being set up. You can prepare and download a draft here.</p>}
    <div className="flex flex-wrap gap-3">
      <button className="button" disabled={sending}>{sending ? 'Sending…' : school.endpoint ? (registration ? 'Submit registration request' : 'Send enquiry') : school.whatsapp ? 'Continue to WhatsApp' : school.email ? 'Open email draft' : 'Prepare enquiry'} <ArrowRight size={18}/></button>
      {registration && <button type="button" className="button secondary" disabled={sending} onClick={() => {
        setPdfStatus('')
        pdfDialog.current.querySelector('form').reset()
        pdfDialog.current.showModal()
      }}>Register using Parivahan</button>}
      {draft && <button type="button" className="button secondary" onClick={downloadDraft}>Download draft</button>}
    </div>
    <p className="form-status" role="status">{status}</p>
  </form>
    {registration && <dialog ref={registrationSuccessDialog} aria-labelledby="registration-success-title" aria-describedby="registration-success-description" onClose={() => window.location.assign('/')}>
      <div className="dialog-body registration-success">
        <Check size={40} aria-hidden="true"/>
        <h2 id="registration-success-title">Registration request received</h2>
        <p id="registration-success-description">Our staff will contact you to confirm enrolment.</p>
        <button type="button" className="button" autoFocus onClick={() => registrationSuccessDialog.current.close()}>Back to main page <ArrowRight size={18}/></button>
      </div>
    </dialog>}
    {registration && <dialog ref={pdfDialog} aria-labelledby="parivahan-upload-title" onCancel={event => {
      if (readingPdf) event.preventDefault()
    }}>
      <div className="dialog-body parivahan-upload">
        <h2 id="parivahan-upload-title">Upload your Parivahan PDF</h2>
        <p>Use the original PDF from Parivahan, up to 5 MB. We’ll fill in your registration details so you can review them before submitting.</p>
        <form onSubmit={importParivahan}>
          <label>Parivahan PDF<input name="parivahanPdf" type="file" accept=".pdf,application/pdf" required disabled={readingPdf}/></label>
          {pdfStatus && <p role="alert" className="form-status">{pdfStatus}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="button" disabled={readingPdf}>{readingPdf ? 'Reading PDF…' : 'Use PDF details'}</button>
            <button type="button" className="button secondary" disabled={readingPdf} onClick={() => pdfDialog.current.close()}>Cancel</button>
          </div>
        </form>
      </div>
    </dialog>}
  </>
}

const loaderStart = performance.getEntriesByName('site-loader-start', 'mark')[0]?.startTime
const remainingLoaderTime = 1200 - (performance.now() - (loaderStart ?? 0))

function renderApp() {
  const path = location.pathname.replace(/\/$/, '')
  const showAbout = path === '/about'
  const showRegistration = path === '/register'
  const showBlog = ['/blog', '/blog/instagram'].includes(path)
  if (showBlog) document.title = 'Blog | SMS Motor Driving School'
  if (showAbout) document.title = 'About | SMS Motor Driving School, Trivandrum'
  if (showRegistration) document.title = 'Student registration | SMS Motor Driving School'
  createRoot(document.getElementById('root')).render(<App showBlog={showBlog} showAbout={showAbout} showRegistration={showRegistration}/>)
}

if (remainingLoaderTime > 0) {
  setTimeout(renderApp, remainingLoaderTime)
} else {
  renderApp()
}

