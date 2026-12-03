import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const serviceGroups = [
  ['Driving licence services', [
    ['Driving Licence Renewal', 'Assistance with renewing your driving licence and preparing the required documents.'],
    ['Learner’s Licence', 'Guidance with learner’s licence applications and test slot booking.'],
    ['New Driving Licence', 'Support with driving licence applications and driving test appointments.'],
    ['Duplicate Driving Licence', 'Application assistance for a lost or damaged driving licence.'],
    ['Change of Address in Licence', 'Help with updating the address on your driving licence.'],
    ['Addition of Vehicle Class', 'Guidance on adding another vehicle class to your driving licence.'],
  ]],
  ['Vehicle-related services', [
    ['RC Renewal', 'Assistance with renewal of your vehicle’s Registration Certificate (RC).'],
    ['Transfer of Ownership', 'Support with RC ownership transfer when buying or selling a vehicle.'],
    ['Duplicate RC', 'Help with applying for a replacement Registration Certificate.'],
    ['Change of Address in RC', 'Assistance with updating your address in vehicle registration records.'],
    ['Vehicle NOC', 'Guidance with No Objection Certificate applications for vehicle transfers.'],
    ['Hypothecation Services', 'Support with adding or removing vehicle loan hypothecation in the RC.'],
    ['Fitness Certificate Renewal', 'Guidance with vehicle fitness renewal applications and appointments.'],
    ['Vehicle Tax & Permit Assistance', 'Help with vehicle tax payments and permit-related applications.'],
  ]],
]

const serviceIcon = kind => kind ? '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m5 14 3-7h16l3 7M4 14h24v11H4zM9 25v3M23 25v3M8 19h3M21 19h3"/></svg>' : '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="5" width="26" height="22" rx="4"/><circle cx="11" cy="13" r="3"/><path d="M6 22c0-5 10-5 10 0M21 12h4M21 17h4"/></svg>'
const servicesContent = `<main id="page-main" class="page-main sms-services-page">
<link rel="stylesheet" href="/dricub-assets/sms-services.css">
<section class="sms-svc-hero" aria-labelledby="services-title">
<div class="sms-svc-hero-grid">
<div class="sms-svc-hero-copy">
<div class="sms-svc-kicker sms-svc-rise">Your journey. Our support.</div>
<h1 id="services-title" class="sms-svc-rise sms-svc-rise-1">Less paperwork.<br><span>More open roads.</span></h1>
<div class="sms-svc-road" aria-hidden="true"></div>
<p class="sms-svc-lead sms-svc-rise sms-svc-rise-2">Licence renewals, RC updates and everything in between.<br>Get the guidance you need to keep moving.</p>
<div class="sms-svc-actions sms-svc-rise sms-svc-rise-3"><a class="sms-svc-button" href="#licence-services">Explore services <span aria-hidden="true">↗</span></a><a class="sms-svc-text-link" href="/contact/">Talk to our team →</a></div>
<ul class="sms-svc-tags sms-svc-rise sms-svc-rise-4"><li><span aria-hidden="true">✓</span> Application guidance</li><li><span aria-hidden="true">✓</span> Document support</li><li><span aria-hidden="true">✓</span> RTO assistance</li></ul>
</div>
<div class="sms-svc-visual" aria-hidden="true">
<div class="sms-svc-route">The road ahead starts here</div>
<svg class="sms-svc-art" viewBox="0 0 400 400" focusable="false">
<circle class="sms-svc-pulse" cx="200" cy="200" r="190" fill="none" stroke="#B51D2E" stroke-width="1.5"/>
<circle class="sms-svc-pulse sms-svc-pulse-2" cx="200" cy="200" r="190" fill="none" stroke="#B51D2E" stroke-width="1.5"/>
<circle cx="200" cy="200" r="196" fill="none" stroke="#D3D5CC" stroke-width="1.5" stroke-dasharray="3 9"/>
<g class="sms-svc-art-orbit"><g transform="translate(200 4)"><circle r="9" fill="#B51D2E"/><circle r="3.5" fill="#EEEFE9"/></g></g>
<g class="sms-svc-art-wheel">
<circle cx="200" cy="200" r="158" fill="none" stroke="#DCDDD5" stroke-width="30"/>
<circle cx="200" cy="200" r="158" fill="none" stroke="#C9CBC1" stroke-width="2" stroke-dasharray="2 8"/>
<path d="M44 200 Q200 170 356 200 L356 218 Q200 196 44 218Z" fill="#CFD1C8"/>
<path d="M190 218 L170 356 L230 356 L210 218Z" fill="#CFD1C8"/>
<circle cx="200" cy="205" r="42" fill="#1E2A38"/>
<circle cx="200" cy="205" r="30" fill="none" stroke="#2F3E50" stroke-width="2"/>
<circle cx="200" cy="205" r="14" fill="#B51D2E"/>
<rect x="196" y="38" width="8" height="26" rx="4" fill="#B51D2E"/>
</g>
<g class="sms-svc-spark sms-svc-spark-one"><path d="M330 68v24M318 80h24" stroke="#B51D2E" stroke-width="2" stroke-linecap="round"/></g>
<g class="sms-svc-spark sms-svc-spark-two"><path d="M72 322v16M64 330h16" stroke="#1E2A38" stroke-width="2" stroke-linecap="round"/></g>
</svg>
<div class="sms-svc-hero-card">
<div class="sms-svc-hero-card-header"><div class="sms-svc-hero-card-brand">${serviceIcon(0)}<span>SMS Motor<br>Driving School</span></div><span aria-hidden="true" class="sms-svc-hero-card-arrow">↗</span></div>
<div class="sms-svc-hero-card-body"><div class="sms-svc-doc-label">Your next chapter</div><strong>Ready for<br>the road.</strong><div class="sms-svc-doc-bottom">Licence + vehicle services</div></div>
</div>
<div class="sms-svc-floating">
<svg viewBox="0 0 30 24" aria-hidden="true"><path d="M3 14l3-8h18l3 8M2 14h26v6H2zM7 20v2M23 20v2M7 17h3M20 17h3"/></svg>
<div class="sms-svc-chip-copy"><div>RC renewal?</div><b>Let's get it moving.</b></div>
<span class="sms-svc-check" aria-hidden="true">✓</span>
</div>
</div>
</div>
</section>
<nav class="sms-svc-nav" aria-label="Service categories"><div class="sms-svc-wrap"><span>FIND YOUR SERVICE</span><a href="#licence-services">Driving licence ↘</a><a href="#vehicle-services">Vehicle services ↘</a></div></nav>
<div class="sms-svc-catalog sms-svc-wrap">
${serviceGroups.map(([title, items], group) => `<section class="sms-svc-group" id="${group ? 'vehicle' : 'licence'}-services" aria-labelledby="sms-svc-heading-${group}"><div class="sms-svc-section-head"><div><p class="sms-svc-kicker">0${group + 1} / ${group ? 'YOUR VEHICLE' : 'YOUR LICENCE'}</p><h2 id="sms-svc-heading-${group}">${title}</h2></div><p>${group ? 'Keep your vehicle records up to date.<br>We’ll help with the next steps.' : 'From your first application to your next renewal.<br>Support at every turn.'}</p></div><div class="sms-svc-grid">${items.map(([name, description], index) => `<a class="sms-svc-card${index === 0 ? ' sms-svc-card-featured' : ''}" href="/contact/?service=${encodeURIComponent(name)}"><div class="sms-svc-card-top"><span class="sms-svc-icon">${serviceIcon(group)}</span>${index === 0 ? '<span class="sms-svc-pill">RENEWALS</span>' : `<span class="sms-svc-number">${String(index + 1).padStart(2, '0')}</span>`}</div><h3>${name}</h3><p>${description}</p><span class="sms-svc-card-link">Enquire about this service <span aria-hidden="true">↗</span></span></a>`).join('')}</div></section>`).join('')}
<section class="sms-svc-cta" aria-labelledby="sms-svc-cta-title"><div><p class="sms-svc-kicker">LET’S MAKE IT SIMPLE</p><h2 id="sms-svc-cta-title">Not sure where to start?</h2><p>Tell us what you need. Our team will guide you through<br>the documents, fees and next steps.</p></div><a class="sms-svc-button" href="/contact/">Let’s talk ↗</a></section><div class="sms-svc-note"><p>Service availability depends on your state and RTO. Approvals are issued by the transport authority.</p><a href="https://parivahan.gov.in/" target="_blank" rel="noopener noreferrer">Visit Parivahan Sewa ↗</a></div></div></main>`

export async function updateServices() {
  const root = resolve(import.meta.dirname, '../theme')
  const directory = resolve(root, 'pages/our-services')
  await mkdir(directory, { recursive: true })
  let page = await readFile(resolve(root, 'pages/about/index.html'), 'utf8')
  page = page.replaceAll('About — Coming Soon', 'Our Services — Coming Soon')
    .replaceAll('about-title', 'services-title')
    .replace('>About us</p>', '>Our Services</p>')
    .replaceAll('https://smartdata.tonytemplates.com/dricub-driving-school/about/', 'https://smartdata.tonytemplates.com/dricub-driving-school/our-services/')
  page = page.replace(/<header\b[\s\S]*?<\/header>/, header => header.replace(/\b(current-menu-item|current_page_item|page_item|page-item-77)\b/g, ''))
  page = page.replaceAll('Our Services — Coming Soon', 'Our Services')
    .replace(/<main\b[\s\S]*?<\/main>/, servicesContent)
  await writeFile(resolve(directory, 'index.html'), page)

  async function updateNavigation(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name)
      if (entry.isDirectory()) await updateNavigation(path)
      else if (entry.name.endsWith('.html')) {
        const html = await readFile(path, 'utf8')
        const active = path === resolve(root, 'pages/our-services/index.html')
        const link = `<li class="main-menu-item menu-item${active ? ' current-menu-item' : ''}"><a href="/our-services/" class="menu-link main-menu-link"${active ? ' aria-current="page"' : ''}><span data-hover="Our Services">Our Services</span></a></li>`
        const updated = html.replace(/<header\b[\s\S]*?<\/header>/, header => {
          header = header.replace(/<li\b[^>]*>\s*<a href="\/our-services\/"[\s\S]*?<\/li>/g, '')
          return header.replace(/(<li\b[^>]*>\s*<a href="\/about\/"[\s\S]*?<\/li>)/, '$1' + link)
        })
        if (updated !== html) await writeFile(path, updated)
      }
    }
  }
  await updateNavigation(resolve(root, 'pages'))
  const manifestPath = resolve(root, 'manifest.json')
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  if (!manifest.routes.includes('/our-services/')) manifest.routes.push('/our-services/')
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await updateServices()
