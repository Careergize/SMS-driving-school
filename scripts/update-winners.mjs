import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export async function updateWinners() {
  const root = resolve(import.meta.dirname, '..')
  const path = resolve(root, 'theme/pages/index.html')
  let html = await readFile(path, 'utf8')
  const section = await readFile(resolve(root, 'theme/sections/winners.html'), 'utf8')
  html = html.replace(/<section id="todays-winners"[\s\S]*?<\/section>\s*/g, '')
  const programs = html.indexOf('<section id="our-programs"')
  const end = html.indexOf('</section>', programs)
  if (programs < 0 || end < 0) throw new Error('Homepage programs section missing')
  const insertion = end + '</section>'.length
  html = html.slice(0, insertion) + '\n' + section + html.slice(insertion)
  if (!html.includes('/dricub-assets/sms-winners.css')) html = html.replace('</head>', '<link rel="stylesheet" href="/dricub-assets/sms-winners.css"></head>')
  await writeFile(path, html)
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await updateWinners()
