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
  html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>About Us | SMS Motor Driving School</title>')
    .replace(/<meta property="og:title"[^>]*>/, '<meta property="og:title" content="About Us | SMS Motor Driving School" />')
    .replace(/<meta property="og:image"[^>]*>/, '<meta property="og:image" content="/dricub-assets/about/training/car-lesson.webp" />')
    .replace(/<meta property="og:description"[^>]*>/, '<meta property="og:description" content="Discover SMS Motor Driving School in Trivandrum, meet our founder and see hands-on car, scooter and motorcycle training in action." />')
  if (!html.includes('/dricub-assets/about/story.css')) html = html.replace('</head>', '<link rel="stylesheet" href="/dricub-assets/about/story.css"></head>')
  await writeFile(path, html)
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await updateAbout()
