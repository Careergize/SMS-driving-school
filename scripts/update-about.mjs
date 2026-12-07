import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export async function updateAbout() {
  const path = resolve(import.meta.dirname, '../theme/pages/about/index.html')
  let html = await readFile(path, 'utf8')
  const start = html.indexOf('</header>') + '</header>'.length
  const end = html.indexOf('<footer', start)
  if (start < '</header>'.length || end < start) throw new Error('About page layout boundaries missing')
  const content = await readFile(resolve(import.meta.dirname, '../theme/sections/about-story.html'), 'utf8')
  html = html.slice(0, start) + content + html.slice(end)
  html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>Our Story & Team | SMS Motor Driving School</title>')
    .replace(/<meta property="og:title"[^>]*>/, '<meta property="og:title" content="Our Story & Team | SMS Motor Driving School" />')
    .replace(/<meta property="og:image"[^>]*>/, '<meta property="og:image" content="/dricub-assets/about/unnikrishnan-nair-founder.jpeg" />')
    .replace(/<meta property="og:description"[^>]*>/, '<meta property="og:description" content="Meet founder Unnikrishnan Nair and discover the SMS journey: a mechanical career beginning in 1985, a driving school founded in Trivandrum in 1997, and a commitment to driver training and road awareness." />')
  if (!html.includes('/dricub-assets/about/story.css')) html = html.replace('</head>', '<link rel="stylesheet" href="/dricub-assets/about/story.css"></head>')
  await writeFile(path, html)
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await updateAbout()
