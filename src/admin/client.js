import { useCallback, useEffect, useState } from 'react'
import { db } from '../lib/supabase.js'

// Only the admin pages load this. What an admin may do is decided by the database, not here.
export { db }

export async function run(query) {
  const { data, error } = await query
  if (error) throw error
  return data
}

const MESSAGES = {
  BAD_STATUS_CHANGE: 'This order has already moved to another step. It has been refreshed.',
  ORDER_NOT_FOUND: 'This order no longer exists.',
  NOT_ALLOWED: 'This login isn’t an admin.',
  'Invalid login credentials': 'Wrong email or password.',
  'Email not confirmed': 'This login isn’t confirmed yet. Confirm it in Supabase under Authentication, Users.',
}
export function explain(error) {
  if (error?.friendly) return error.message
  const text = error?.message ?? ''
  if (MESSAGES[text]) return MESSAGES[text]
  if (/fetch|network|load failed/i.test(text)) return 'No connection. Check your internet and try again.'
  if (/jwt|expired/i.test(text)) return 'You were signed out. Please sign in again.'
  if (error?.code === '42501') return 'This login isn’t allowed to do that.'
  return `That didn’t work. Try again. (${text || 'unknown problem'})`
}
export const friendly = (message) => Object.assign(new Error(message), { friendly: true })

// Loads something when a page opens. `load` must keep the same identity between renders.
export function useLoad(load) {
  const [state, setState] = useState({ data: null, error: null })
  const reload = useCallback(async () => {
    try {
      setState({ data: await load(), error: null })
    } catch (error) {
      setState((old) => ({ ...old, error: explain(error) }))
    }
  }, [load])
  useEffect(() => {
    reload()
  }, [reload])
  return { ...state, reload }
}

export const loadOrders = () =>
  run(db.from('orders').select('*,order_items(*)').order('created_at', { ascending: false }).limit(500))

// Small enough to ask for every 30 seconds on the free plan. The full list reloads only when this changes.
export const loadWaiting = () =>
  run(db.from('orders').select('number,payment_status').eq('status', 'pending_payment').order('created_at', { ascending: false }).limit(100))

export const loadAllProducts = () =>
  run(db.from('products').select('*,product_images(*),product_variants(*)').order('created_at', { ascending: false }))

const TABLES = ['categories', 'products', 'product_images', 'product_variants', 'delivery_zones', 'settings', 'site_content', 'orders', 'order_items']
const PAGE = 1000
export async function loadEverything() {
  const backup = { made_at: new Date().toISOString() }
  for (const table of TABLES) {
    const key = table === 'categories' ? 'slug' : 'id'
    backup[table] = []
    let rows
    do {
      const from = backup[table].length
      rows = await run(db.from(table).select('*').order(key).range(from, from + PAGE - 1))
      backup[table].push(...rows)
    } while (rows.length === PAGE)
  }
  return backup
}
