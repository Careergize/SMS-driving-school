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
<section class="sms-svc-hero" aria-labelledby="services-title"><div class="sms-svc-wrap sms-svc-hero-grid"><div><p class="sms-svc-kicker">YOUR JOURNEY. OUR SUPPORT.</p><h1 id="services-title">Less paperwork.<br><em>More open roads.</em></h1><p class="sms-svc-lead">Licence renewals, RC updates and everything in between. Get the guidance you need to keep moving.</p><div class="sms-svc-actions"><a class="sms-svc-button" href="#licence-services">Explore services <span aria-hidden="true">↗</span></a><a class="sms-svc-text-link" href="/contact/">Talk to our team →</a></div><div class="sms-svc-tags"><span>Application guidance</span><span>Document support</span><span>RTO assistance</span></div></div>
<div class="sms-svc-visual" aria-hidden="true"><div class="sms-svc-orbit"></div><span class="sms-svc-route">THE ROAD AHEAD STARTS HERE</span><div class="sms-svc-document"><div class="sms-svc-doc-top">${serviceIcon(0)}<span>SMS MOTOR<br>DRIVING SCHOOL</span><b>↗</b></div><span class="sms-svc-doc-label">YOUR NEXT CHAPTER</span><strong>Ready for<br>the road.</strong><div class="sms-svc-doc-bottom"><span>LICENCE + VEHICLE SERVICES</span><span>✦</span></div></div><div class="sms-svc-floating">${serviceIcon(1)}<span>RC renewal?<br><b>Let’s get it moving.</b></span><span class="sms-svc-check">✓</span></div></div></div></section>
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
