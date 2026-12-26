import { db, friendly, run } from './client.js'

const SIZES = { lg: 1400, sm: 500 }

const MAX_BYTES = 1_000_000 // The storage bucket refuses files over 1 MB.

const toBlob = (canvas, type, quality = 0.82) => new Promise((resolve) => canvas.toBlob(resolve, type, quality))

async function toSmallBlob(canvas, type) {
  let blob
  for (const quality of [0.82, 0.65, 0.45]) {
    blob = await toBlob(canvas, type, quality)
    if (blob?.type !== type || blob.size <= MAX_BYTES) break
  }
  return blob
}

async function shrink(bitmap, longest) {
  const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const webp = await toSmallBlob(canvas, 'image/webp')
  // Safari can't make WebP files and silently returns PNG instead.
  return webp?.type === 'image/webp' ? webp : toSmallBlob(canvas, 'image/jpeg')
}

// Makes the two sizes the shop uses. Phone photos of 5 MB become about 200 KB.
export async function preparePhoto(file) {
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw friendly(`${file.name} couldn’t be opened. Use a JPG or PNG photo.`)
  }
  const [lg, sm] = [await shrink(bitmap, SIZES.lg), await shrink(bitmap, SIZES.sm)]
  bitmap.close()
  return { id: crypto.randomUUID(), lg, sm, preview: URL.createObjectURL(sm) }
}

const smallPath = (path) => path.replace(/-lg\.(webp|jpg)$/, '-sm.$1')
const bucket = () => db.storage.from('products')

export async function uploadPhoto(folder, photo) {
  const path = `${folder}/${photo.id}-lg.${photo.lg.type === 'image/webp' ? 'webp' : 'jpg'}`
  // upsert, so saving again after a lost connection works.
  const options = (blob) => ({ contentType: blob.type, cacheControl: '31536000', upsert: true })
  await run(bucket().upload(smallPath(path), photo.sm, options(photo.sm)))
  await run(bucket().upload(path, photo.lg, options(photo.lg)))
  return path
}

export const deletePhotos = (paths) => (paths.length ? run(bucket().remove(paths.flatMap((p) => [p, smallPath(p)]))) : null)
