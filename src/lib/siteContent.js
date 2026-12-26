// What the owner can edit in /admin/website, with the text and photos used until they do.
// No browser code here: the tests and the Netlify functions use it too.
const demo = (slug) => `/images/categories/${slug}.jpg`

export const MAX_SLIDES = 5
export const POLICY_NAMES = ['delivery', 'returns', 'privacy', 'terms']

// The parts of the home page under the banners, in their first order.
export const SECTIONS = {
  categories: 'Shop by category',
  arrivals: 'New arrivals',
  collections: 'What are you dressing for?',
  instagram: 'Instagram',
  why: 'Why shop with us',
  visit: 'See it in person',
  reviews: 'Google review',
}

export const DEFAULT_SITE = {
  announcement: '',
  party: true,
  slides: [
    {
      image: demo('woollen-suits'),
      title: 'Winter woollens, festive suits',
      text: 'Stitched and unstitched suits, gowns, shawls and knits from GuruKirpa Collection in Noorpur.',
      link: '/shop',
    },
    { image: demo('sharara-sets'), title: 'Dressed for the celebration', text: 'Sharara sets, gowns and suits for festive days and special moments.', link: '/shop?group=ethnic' },
    { image: demo('stoles-shawls'), title: 'A shawl for every outfit', text: 'Elegant wraps to layer over suits, sarees and everyday wear.', link: '/shop/stoles-shawls' },
  ],
  collections: { winter: demo('woollen-suits'), ethnic: demo('sharara-sets'), western: demo('jeans') },
  sections: Object.keys(SECTIONS).map((id) => ({ id, show: true })),
  owner: '/images/owner.webp',
  address: '',
  hours: '',
  policies: { delivery: '', returns: '', privacy: '', terms: '' },
}

const text = (value, max, fallback = '') => (typeof value === 'string' ? value.slice(0, max) : fallback)
// A photo is one of ours (/images/...), one in storage (site/...-lg.webp), or an unsaved one in the preview.
const image = (value, fallback) => (typeof value === 'string' && /^(\/images\/|blob:|[\w-]+\/)[\w./:-]+$/.test(value) ? value : fallback)
const link = (value) => (typeof value === 'string' && /^\/(?!\/)[\w/?=&-]*$/.test(value) ? value : '/shop')

// Every section appears once. One added to the site later shows up at the end.
function sections(raw) {
  const kept = []
  for (const s of Array.isArray(raw) ? raw : [])
    if (s && Object.hasOwn(SECTIONS, s.id) && !kept.some((k) => k.id === s.id)) kept.push({ id: s.id, show: s.show !== false })
  return [...kept, ...Object.keys(SECTIONS).filter((id) => !kept.some((k) => k.id === id)).map((id) => ({ id, show: true }))]
}

// Unexpected or missing values fall back to the defaults, so saved content can't break the site.
export function cleanSite(raw) {
  const r = raw && typeof raw === 'object' ? raw : {}
  const d = DEFAULT_SITE
  const slides = (Array.isArray(r.slides) ? r.slides : [])
    .filter((s) => s && text(s.title, 80).trim())
    .slice(0, MAX_SLIDES)
    .map((s) => ({ image: image(s.image, d.slides[0].image), title: text(s.title, 80), text: text(s.text, 200), link: link(s.link) }))
  return {
    announcement: text(r.announcement, 120),
    party: r.party !== false,
    slides: slides.length ? slides : d.slides,
    collections: Object.fromEntries(Object.entries(d.collections).map(([id, photo]) => [id, image(r.collections?.[id], photo)])),
    sections: sections(r.sections),
    owner: image(r.owner, d.owner),
    address: text(r.address, 300),
    hours: text(r.hours, 200),
    policies: Object.fromEntries(POLICY_NAMES.map((name) => [name, text(r.policies?.[name], 8000)])),
  }
}
