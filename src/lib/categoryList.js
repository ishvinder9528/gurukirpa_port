// Categories, as rows from the database. The owner manages them in /admin/website.
// No browser code here: the tests and the Netlify functions use it too.
import { CATEGORY_GROUPS } from '../data.js'

export const GROUPS = CATEGORY_GROUPS.map(({ id, title, blurb }) => ({ id, title, blurb }))

const BUILT_IN = new Set(CATEGORY_GROUPS.flatMap((g) => g.items.map((c) => c.slug)))
// The first 12 categories have a demo photo until the owner uploads one.
export const originalPhoto = (slug) => (BUILT_IN.has(slug) ? `/images/categories/${slug}.jpg` : '')

// Used until the database answers, or if it can't be reached.
export const DEFAULT_ROWS = CATEGORY_GROUPS.flatMap((g) =>
  g.items.map((c) => ({ slug: c.slug, name: c.name, group_title: g.title, description: c.desc, tag: c.tag ?? null, image_path: null, visible: true })),
)

export function cleanCategories(rows) {
  if (!Array.isArray(rows)) return cleanCategories(DEFAULT_ROWS)
  return rows
    .filter((r) => r && r.slug && r.name && r.visible !== false)
    .map((r) => ({
      slug: r.slug,
      name: r.name,
      desc: r.description ?? '',
      tag: r.tag || '',
      photo: r.image_path || originalPhoto(r.slug),
      group: (GROUPS.find((g) => g.title === r.group_title) ?? GROUPS.at(-1)).id,
    }))
}

// Collections with nothing in them are left out.
export const toGroups = (categories) =>
  GROUPS.map((g) => ({ ...g, items: categories.filter((c) => c.group === g.id) })).filter((g) => g.items.length)
