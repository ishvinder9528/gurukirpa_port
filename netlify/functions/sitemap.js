import { SHOP } from '../../src/data.js'
import { DEFAULT_ROWS } from '../../src/lib/categoryList.js'
import { SUPABASE_KEY, SUPABASE_URL } from '../../src/lib/supabaseConfig.js'

const PAGES = [
  '/', '/shop', '/about', '/contact', '/policies/delivery', '/policies/privacy', '/policies/terms',
]

const read = async (query) => {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${query}`, { headers: { apikey: SUPABASE_KEY }, signal: AbortSignal.timeout(8_000) })
  if (!response.ok) throw new Error(`Supabase returned ${response.status}`)
  return response.json()
}

export default async function handler() {
  let categories = DEFAULT_ROWS
  let products = []
  try {
    ;[categories, products] = await Promise.all([
      read('categories?visible=is.true&select=slug&order=sort'),
      read('products?visible=is.true&select=slug,categories!inner(slug)&order=created_at.desc'),
    ])
  } catch (error) {
    // The fixed pages are still worth listing.
    console.error('[sitemap]', error.message)
  }
  const urls = [...PAGES, ...categories.map((c) => `/shop/${c.slug}`), ...products.map((p) => `/product/${p.slug}`)]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((path) => `  <url><loc>${SHOP.url}${path}</loc></url>`).join('\n')}
</urlset>
`
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600', 'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=21600' },
  })
}

export const config = { path: '/sitemap.xml' }
