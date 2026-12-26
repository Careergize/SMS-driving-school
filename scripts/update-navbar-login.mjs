import { readFile, writeFile } from 'node:fs/promises'

const { routes } = JSON.parse(await readFile(new URL('../theme/manifest.json', import.meta.url), 'utf8'))
const login = '<li class="main-menu-item menu-item sms-login-item"><a href="/login" class="menu-link main-menu-link sms-navbar-login"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5M15 12H3"/></svg><span>Login</span></a></li>'
let updated = 0
for (const route of routes) {
  const file = new URL('../theme/pages' + route + 'index.html', import.meta.url)
  const html = await readFile(file, 'utf8')
  if (html.includes('sms-navbar-login')) continue
  const next = html.replace(/(<\/ul>\s*<\/nav>)/, login + '\n$1')
  if (next === html) throw new Error(`Navigation not found: ${route}`)
  await writeFile(file, next)
  updated++
}
console.log(`Updated navigation on ${updated} theme pages.`)
