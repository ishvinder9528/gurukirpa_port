import { db, friendly, run } from './client.js'
import { deletePhotos, uploadPhoto } from './photos.js'
import { cleanSite } from '../lib/siteContent.js'

export async function loadSite() {
  try {
    const row = await run(db.from('site_content').select('content').single())
    return cleanSite(row.content)
  } catch (error) {
    if (error.code === 'PGRST205' || error.code === '42P01') return { missing: true }
    throw error
  }
}

// Replaces each new photo in the draft, wherever it is, with what `change` returns.
function mapPhotos(value, change) {
  if (value?.lg) return change(value)
  if (Array.isArray(value)) return value.map((v) => mapPhotos(v, change))
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapPhotos(v, change)]))
  return value
}
export const forPreview = (draft) => mapPhotos(draft, (photo) => photo.preview)

const storedPhotos = (site) => new Set(JSON.stringify(site).match(/site\/[\w-]+-lg\.(?:webp|jpg)/g))

export async function saveSite(draft, before) {
  const fresh = new Set()
  mapPhotos(draft, (photo) => fresh.add(photo))
  // The path is kept on the photo, so saving again after a lost connection doesn't upload it twice.
  for (const photo of fresh) photo.path ??= await uploadPhoto('site', photo)
  const content = cleanSite(mapPhotos(draft, (photo) => photo.path))
  const saved = await run(
    db.from('site_content').update({ content, updated_at: new Date().toISOString() }).eq('id', true).select('content'),
  )
  if (!saved.length) throw friendly('Nothing was saved. Sign in again and retry.')
  const used = storedPhotos(content)
  const unused = [...storedPhotos(before)].filter((path) => !used.has(path))
  // The page is already saved. A leftover file does no harm.
  if (unused.length) await deletePhotos(unused).catch(() => {})
  return content
}
