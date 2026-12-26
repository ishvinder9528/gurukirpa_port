import { withMeta } from '../lib/meta.js'
import { SHOP } from '../../src/data.js'
import { cleanCategories } from '../../src/lib/categoryList.js'
import { categoryText, productText } from '../../src/lib/pageText.js'
import { SUPABASE_KEY, SUPABASE_URL } from '../../src/lib/supabaseConfig.js'

// Category photos may be one of ours (/images/...) or one the owner uploaded.
const photoAddress = (path) =>
  !path ? null : path.startsWith('/') ? SHOP.url + path : `${SUPABASE_URL}/storage/v1/object/public/products/${path.replace(/-lg\.(webp|jpg)$/, '-sm.$1')}`

const KINDS = {
  product: {
    query: 'products?visible=is.true&select=name,description,product_images(path,sort),categories!inner(slug)',
    details: (p) => ({ text: productText(p), photo: p.product_images.sort((a, b) => a.sort - b.sort)[0]?.path }),
  },
  shop: {
    query: 'categories?visible=is.true&select=slug,name,group_title,description,tag,image_path',
    details: (row) => {
      const [category] = cleanCategories([row])
      return { text: categoryText(category), photo: category.photo }
    },
  },
}

// Puts the product's or category's name, text and photo in the page, so shared links show them.
export default async function handler(request, context) {
  const response = await context.next()
  if (!response.headers.get('content-type')?.includes('text/html')) return response
  const copy = response.clone()
  try {
    const { pathname } = new URL(request.url)
    const [, type, slug = ''] = pathname.split('/')
    const kind = KINDS[type]
    if (!kind || !/^[a-z0-9-]+$/.test(slug)) return response
    const reply = await fetch(`${SUPABASE_URL}/rest/v1/${kind.query}&slug=eq.${slug}`, {
      headers: { apikey: SUPABASE_KEY },
      signal: AbortSignal.timeout(2500),
    })
    if (!reply.ok) return response
    const [found] = await reply.json()
    const headers = new Headers(response.headers)
    headers.delete('content-length')
    // The page still shows "not found"; the status tells Google the same. The admin preview is not a real product.
    if (!found) return new Response(response.body, { status: slug === 'preview' ? 200 : 404, headers })
    const { text, photo } = kind.details(found)
    const html = withMeta(await response.text(), { title: text[0], description: text[1], path: `/${type}/${slug}`, image: photoAddress(photo) })
    return new Response(html, { status: 200, headers })
  } catch (error) {
    console.error('[shop pages]', error.message)
    return copy
  }
}

export const config = { path: ['/product/*', '/shop/*'] }
