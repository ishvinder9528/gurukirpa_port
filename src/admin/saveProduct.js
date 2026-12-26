import { db, friendly, run } from './client.js'
import { deletePhotos, uploadPhoto } from './photos.js'
import { slugify } from './rules.js'

const numberOrNull = (value) => (String(value ?? '').trim() === '' ? null : Number(value))
const textOrNull = (value) => value?.trim() || null

// Ids are made in the browser, so pressing Save again after a failure repeats the same save.
export async function saveProduct(form, before) {
  const product = {
    id: form.id,
    slug: before?.slug ?? slugify(form.name),
    name: form.name.trim(),
    category_slug: form.category_slug,
    description: form.description.trim(),
    fabric: textOrNull(form.fabric),
    stitching: form.stitching || null,
    price: numberOrNull(form.price),
    sale_price: numberOrNull(form.sale_price),
    visible: form.visible,
    featured: form.featured,
  }
  try {
    await run(db.from('products').upsert(product))
  } catch (error) {
    if (error.code !== '23505' || before) throw error
    // Another product already has this web address.
    await run(db.from('products').upsert({ ...product, slug: `${product.slug}-${form.id.slice(0, 4)}` }))
  }

  await saveVariants(form, before)

  const photos = []
  for (const photo of form.photos) photos.push({ id: photo.id, path: photo.path ?? (photo.path = await uploadPhoto(form.id, photo)) })
  if (photos.length) await run(db.from('product_images').upsert(photos.map((p, sort) => ({ ...p, product_id: form.id, sort }))))

  const removed = (before?.product_images ?? []).filter((old) => !photos.some((p) => p.id === old.id))
  if (removed.length) {
    await run(db.from('product_images').delete().in('id', removed.map((p) => p.id)))
    // The product is already saved. A leftover file does no harm, so don't report it as a failure.
    await deletePhotos(removed.map((p) => p.path)).catch(() => {})
  }
}

async function saveVariants(form, before) {
  const old = new Map((before?.product_variants ?? []).map((v) => [v.id, v]))
  const rows = form.variants.map((v) => ({ id: v.id, product_id: form.id, size: v.size.trim(), colour: v.colour.trim(), stock: Number(v.stock) }))

  const gone = [...old.keys()].filter((id) => !rows.some((r) => r.id === id))
  if (gone.length) await run(db.from('product_variants').delete().in('id', gone))

  for (const row of rows) {
    const was = old.get(row.id)
    if (!was) {
      await run(db.from('product_variants').upsert(row))
      continue
    }
    const changes = {}
    for (const key of ['size', 'colour', 'stock']) if (row[key] !== was[key]) changes[key] = row[key]
    if (!Object.keys(changes).length) continue
    let query = db.from('product_variants').update(changes).eq('id', row.id)
    // If an order changed the stock while this page was open, don't overwrite it.
    if ('stock' in changes) query = query.eq('stock', was.stock)
    const updated = await run(query.select('id'))
    if (updated.length) continue
    // An earlier try may have saved this row before the connection dropped.
    const [now] = await run(db.from('product_variants').select('size,colour,stock').eq('id', row.id))
    if (!now || Object.keys(changes).some((key) => now[key] !== row[key]))
      throw friendly(
        `The stock of ${[row.colour, row.size].filter(Boolean).join(', ') || 'this product'} changed while you were editing, probably because of an order. Open the product again and check the number.`,
      )
  }
}

export async function deleteProduct(product) {
  await run(db.from('products').delete().eq('id', product.id))
  await deletePhotos(product.product_images.map((p) => p.path))?.catch?.(() => {})
}
