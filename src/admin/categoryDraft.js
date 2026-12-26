import { db, friendly, run } from './client.js'
import { deletePhotos, uploadPhoto } from './photos.js'
import { slugify } from './rules.js'

const FIELDS = ['slug', 'name', 'group_title', 'description', 'tag', 'image_path', 'visible']
const toRow = (c) => Object.fromEntries(FIELDS.map((f) => [f, c[f] ?? null]))

// `products` is how many products each category has. One with products can't be removed.
export async function loadCategories() {
  const [rows, products] = await Promise.all([
    run(db.from('categories').select('*').order('sort')),
    run(db.from('products').select('category_slug')),
  ])
  return rows.map((r) => ({ ...toRow(r), products: products.filter((p) => p.category_slug === r.slug).length }))
}

function newSlug(name, taken) {
  const base = slugify(name, 'category')
  let slug = base
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
  taken.add(slug)
  return slug
}

const stored = (rows) => rows.map((r) => r.image_path).filter((path) => path?.startsWith('site/'))

export async function saveCategories(draft, before) {
  for (const c of draft) if (c.image_path?.lg) c.image_path.path ??= await uploadPhoto('site', c.image_path)
  const taken = new Set([...before, ...draft].map((c) => c.slug).filter(Boolean))
  const rows = draft.map((c, i) => {
    // The address is made once and kept on the draft, so saving again after a failure repeats the same save.
    c.slug ??= newSlug(c.name, taken)
    return { ...toRow(c), name: c.name.trim(), description: c.description.trim(), tag: c.tag?.trim() || null, image_path: c.image_path?.path ?? (c.image_path || null), sort: (i + 1) * 10 }
  })
  const removed = before.filter((b) => !rows.some((r) => r.slug === b.slug)).map((b) => b.slug)
  if (removed.length) {
    try {
      await run(db.from('categories').delete().in('slug', removed))
    } catch (error) {
      if (error.code === '23503') throw friendly('A category you removed still has products. Move or delete its products first, then reload this page.')
      throw error
    }
  }
  if (rows.length) await run(db.from('categories').upsert(rows))

  const used = new Set(stored(rows))
  const unused = stored(before).filter((path) => !used.has(path))
  // The categories are already saved. A leftover file does no harm.
  if (unused.length) await deletePhotos(unused).catch(() => {})
  return rows.map((r, i) => ({ ...toRow(r), products: draft[i].products ?? 0 }))
}
