import { SHOP } from '../../src/data.js'

const escape = (value) =>
  String(value).replace(/\s+/g, ' ').trim().replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// WhatsApp and Facebook read only the page's HTML, not what the browser builds later.
export function withMeta(html, { title, description, path, image }) {
  const full = escape(`${title} | ${SHOP.name}`)
  const about = escape(description).slice(0, 300)
  const url = escape(SHOP.url + path)
  const set = (page, pattern, value) => page.replace(pattern, (_all, before, after) => before + value + after)
  let out = set(html, /(<title>)[\s\S]*?(<\/title>)/, full)
  out = set(out, /(<meta\s+name="description"\s+content=")[^"]*(")/, about)
  out = set(out, /(<link rel="canonical" href=")[^"]*(")/, url)
  out = set(out, /(<meta property="og:title" content=")[^"]*(")/, full)
  out = set(out, /(<meta\s+property="og:description"\s+content=")[^"]*(")/, about)
  out = set(out, /(<meta property="og:url" content=")[^"]*(")/, url)
  if (image) {
    out = set(out, /(<meta property="og:image" content=")[^"]*(")/, escape(image))
    out = set(out, /(<meta name="twitter:card" content=")[^"]*(")/, 'summary_large_image')
  }
  return out
}
