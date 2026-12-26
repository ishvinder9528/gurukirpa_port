// Runs after the build. Saves a copy of index.html for each fixed page with its own title and description,
// so Google and WhatsApp see the right text. Product and category pages get theirs from netlify/edge-functions/shop-pages.js.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { withMeta } from '../netlify/lib/meta.js'
import { PAGE_TEXT, policyText } from '../src/lib/pageText.js'
import { POLICIES } from '../src/lib/policies.js'

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const html = readFileSync(path.join(dist, 'index.html'), 'utf8')

const pages = [
  ...Object.entries(PAGE_TEXT).map(([name, text]) => [`/${name}`, text]),
  ...Object.entries(POLICIES).map(([name, { title }]) => [`/policies/${name}`, policyText(title)]),
]
for (const [address, [title, description]] of pages) {
  const file = path.join(dist, `${address}.html`)
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, withMeta(html, { title, description, path: address }))
}
console.log(`Prepared ${pages.length} pages for Google and WhatsApp`)
