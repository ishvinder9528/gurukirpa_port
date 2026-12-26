import { useEffect, useSyncExternalStore } from 'react'
import { SUPABASE_KEY, SUPABASE_URL } from './supabaseConfig.js'

const PRODUCT_FIELDS =
  'id,slug,name,category_slug,description,fabric,stitching,price,sale_price,featured,created_at,' +
  'product_images(path,sort),product_variants(id,size,colour,stock),categories!inner(slug)' // leaves out hidden categories
const FRESH_FOR = 60_000

export async function get(path) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_KEY },
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error(`Shop data returned ${response.status}`)
  return response.json()
}

// Calls a database function. Errors carry a short code such as OUT_OF_STOCK.
export async function rpc(name, args, token) {
  let response, data
  try {
    response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(20_000),
    })
    data = await response.json()
  } catch {
    throw Object.assign(new Error('NETWORK'), { code: 'NETWORK' })
  }
  if (response.status === 401 && token) throw Object.assign(new Error('LOGIN_REQUIRED'), { code: 'LOGIN_REQUIRED' })
  const code = response.ok ? data?.error : (data?.message ?? 'UNKNOWN')
  if (code) throw Object.assign(new Error(code), { code })
  return data
}

export const getSettings = () => get('settings?select=upi_id,pickup_enabled,free_delivery_above').then((rows) => rows[0])

// Photos are stored in two sizes: name-lg.webp and name-sm.webp (or .jpg).
// Photos that ship with the site (/images/...) and unsaved ones in the admin preview (blob:...) are used as they are.
export const photoUrl = (path, small = false) =>
  /^(\/|blob:)/.test(path) ? path : `${SUPABASE_URL}/storage/v1/object/public/products/${small ? path.replace(/-lg\.(webp|jpg)$/, '-sm.$1') : path}`

// One shared copy of the catalogue. The shop is small enough to load it once and filter in the browser.
let state = { status: 'loading', products: [] }
let loadedAt = 0
let loading = null
const listeners = new Set()

// The admin preview shows an unsaved product in place of the saved one.
let draft = null
export function previewProduct(product) {
  draft = product
  update({ status: 'ok', products: state.products })
}

const update = (next) => {
  state = draft ? { status: 'ok', products: [draft, ...next.products.filter((p) => p.id !== draft.id)] } : next
  listeners.forEach((listener) => listener())
}

export function loadProducts() {
  loading ??= get(`products?select=${PRODUCT_FIELDS}&visible=is.true&order=created_at.desc`)
    .then((products) => {
      loadedAt = Date.now()
      for (const p of products) p.product_images.sort((a, b) => a.sort - b.sort)
      update({ status: 'ok', products })
    })
    .catch(() => {
      // Keep showing what we already have if only a refresh failed.
      if (state.status !== 'ok') update({ status: 'error', products: [] })
    })
    .finally(() => {
      loading = null
    })
  return loading
}

export function retryProducts() {
  update({ status: 'loading', products: [] })
  return loadProducts()
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useProducts() {
  useEffect(() => {
    if (Date.now() - loadedAt > FRESH_FOR) loadProducts()
  }, [])
  return useSyncExternalStore(subscribe, () => state)
}
