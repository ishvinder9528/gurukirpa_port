import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { withMeta } from '../netlify/lib/meta.js'
import productPage from '../netlify/edge-functions/shop-pages.js'
import sitemap from '../netlify/functions/sitemap.js'
import { cleanCategories, DEFAULT_ROWS, toGroups } from '../src/lib/categoryList.js'
import { toBlocks } from '../src/lib/policies.js'
import { cleanSite, DEFAULT_SITE, SECTIONS } from '../src/lib/siteContent.js'
import { SUPABASE_URL } from '../src/lib/supabaseConfig.js'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

test('missing or broken website content falls back to the defaults', () => {
  for (const bad of [null, 'x', [], {}, { slides: 'x', collections: null, sections: 4, policies: 5 }]) assert.deepEqual(cleanSite(bad), DEFAULT_SITE)
})

test('website content keeps good values and drops unsafe ones', () => {
  const site = cleanSite({
    slides: [{ title: 'Sale', image: 'site/a-lg.webp', link: '/shop/suits' }, { title: '  ' }, { title: 'Bad', image: 'https://x.test/a.jpg', link: '//x.test' }],
    sections: [{ id: 'reviews', show: false }, { id: 'hack' }, { id: 'reviews' }],
  })
  assert.deepEqual(site.slides.map((s) => [s.title, s.image, s.link]), [
    ['Sale', 'site/a-lg.webp', '/shop/suits'],
    ['Bad', DEFAULT_SITE.slides[0].image, '/shop'],
  ])
  assert.deepEqual(site.sections[0], { id: 'reviews', show: false })
  assert.equal(site.sections.length, Object.keys(SECTIONS).length)
  assert.deepEqual(cleanSite(site), site)
})

test('policy text becomes headings and paragraphs', () => {
  assert.deepEqual(toBlocks('# One\nFirst\nline\n\nSecond\n# Two\n\nThird'), [{ heading: 'One' }, { text: 'First\nline' }, { text: 'Second' }, { heading: 'Two' }, { text: 'Third' }])
  assert.deepEqual(toBlocks(''), [])
})

test('page details are filled in and escaped', () => {
  const out = withMeta(html, { title: 'Red "Suit" <b>', description: 'Soft & $& warm', path: '/product/red', image: 'https://x.test/a.webp' })
  assert.match(out, /<title>Red &quot;Suit&quot; &lt;b&gt; \| GuruKirpa Collection<\/title>/)
  assert.equal(out.split('Soft &amp; $&amp; warm').length, 3)
  assert.match(out, /og:image" content="https:\/\/x.test\/a.webp"/)
  assert.match(out, /canonical" href="https:\/\/gurukirpa.store\/product\/red"/)
})

const open = (slug) =>
  productPage(new Request(`https://gurukirpa.store/product/${slug}`), {
    next: async () => new Response(html, { headers: { 'content-type': 'text/html' } }),
  })

test('product links show the product, and still work if the database is down', async () => {
  globalThis.fetch = async () => Response.json([{ name: 'Red Suit', description: '', product_images: [{ path: 'p/b-lg.webp', sort: 1 }, { path: 'p/a-lg.webp', sort: 0 }] }])
  const good = await (await open('red-suit')).text()
  assert.match(good, /<title>Red Suit \|/)
  assert.match(good, /products\/p\/a-sm\.webp"/)
  globalThis.fetch = async () => Response.json([])
  assert.equal((await open('gone')).status, 404)
  assert.equal((await open('preview')).status, 200)
  globalThis.fetch = async () => {
    throw new Error('offline')
  }
  const down = await open('red-suit')
  assert.equal(down.status, 200)
  assert.equal(await down.text(), html)
})

test('sitemap lists products, and the fixed pages if the database is down', async () => {
  globalThis.fetch = async (url) => Response.json([{ slug: url.includes('/products') ? 'red-suit' : 'kids-wear' }])
  assert.match(await (await sitemap()).text(), /gurukirpa\.store\/shop\/kids-wear</)
  assert.match(await (await sitemap()).text(), /gurukirpa\.store\/product\/red-suit</)
  globalThis.fetch = async () => new Response('', { status: 500 })
  const xml = await (await sitemap()).text()
  assert.match(xml, /\/shop\/suits</)
  assert.doesNotMatch(xml, /\/product\//)
})

test('the security header allows our Supabase project', () => {
  assert.ok(readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8').split(SUPABASE_URL).length === 3)
})

test('categories follow the database: order, hidden ones, photos and collections', () => {
  const row = (slug, extra) => ({ slug, name: slug, group_title: 'Ethnic Wear', description: '', visible: true, image_path: null, ...extra })
  const list = cleanCategories([row('kids', { image_path: 'site/k-lg.webp' }), row('gowns'), row('old', { visible: false }), row('odd', { group_title: 'Unknown' })])
  assert.deepEqual(list.map((c) => [c.slug, c.photo, c.group]), [['kids', 'site/k-lg.webp', 'ethnic'], ['gowns', '/images/categories/gowns.jpg', 'ethnic'], ['odd', '', 'western']])
  assert.deepEqual(toGroups(list).map((g) => g.id), ['ethnic', 'western'])
  assert.equal(cleanCategories(null).length, DEFAULT_ROWS.length)
  assert.deepEqual(cleanCategories([]), [])
})

test('category links show the category', async () => {
  const visit = () => productPage(new Request('https://gurukirpa.store/shop/kids'), { next: async () => new Response(html, { headers: { 'content-type': 'text/html' } }) })
  globalThis.fetch = async () => Response.json([{ slug: 'kids', name: 'Kids Wear', group_title: 'Ethnic Wear', description: 'Small sizes.', image_path: 'site/k-lg.webp' }])
  const page = await (await visit()).text()
  assert.match(page, /<title>Kids Wear \|/)
  assert.match(page, /products\/site\/k-sm\.webp"/)
  globalThis.fetch = async () => Response.json([])
  assert.equal((await visit()).status, 404)
})

test('every page in the app is allowed on Netlify, and the fonts and rules stay on this site', () => {
  const toml = readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8')
  const app = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8')
  const files = ['about', 'contact', 'policies']
  const paths = [...app.matchAll(/path: '(\w+)/g)].map((m) => m[1]).filter((p) => !files.includes(p) && !['orders', 'products', 'website', 'settings'].includes(p))
  assert.ok(paths.length > 7)
  for (const p of paths) assert.match(toml, new RegExp(`from = "/${p}(/\\*)?"\\n  to = "/index.html"\\n  status = 200`), p)
  assert.doesNotMatch(toml, /googleapis|gstatic/)
})

test('the New Year theme is on until the owner switches it off', () => {
  assert.equal(cleanSite({}).party, true)
  assert.equal(cleanSite({ party: false }).party, false)
})
