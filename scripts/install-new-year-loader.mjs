import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const pages = new URL('../theme/pages/', import.meta.url)
const oldLoader = /<div class="loader-wrapper sms-logo-loader"[\s\S]*?<\/div><noscript><style>\.loader-wrapper \{ display: none !important; \}<\/style><\/noscript>/g
const newLoader = `<div id="sms-new-year-loader" class="sms-new-year-loader" role="status" aria-label="Loading SMS Motor Driving School">
  <video muted playsinline loop preload="none" poster="/dricub-assets/sms-new-year-loader.jpg" data-src="/dricub-assets/sms-new-year-loader.mp4" aria-hidden="true"></video>
  <button type="button">Skip greeting</button>
</div><script src="/dricub-assets/new-year-loader.js"></script><noscript><style>.sms-new-year-loader { display:none !important; }</style></noscript>`

async function update(directory) {
  let count = 0
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) count += await update(path)
    else if (entry.name === 'index.html') {
      const html = await readFile(path, 'utf8')
      const next = html.replace(oldLoader, newLoader)
      if (next !== html) { await writeFile(path, next); count++ }
    }
  }
  return count
}
console.log(`Updated ${await update(decodeURIComponent(pages.pathname).replace(/^\/(?=[A-Za-z]:)/, ''))} pages`)
