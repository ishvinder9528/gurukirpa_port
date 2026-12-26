import { useSyncExternalStore } from 'react'
import { createSavedList } from './savedStore.js'
import { changeQuantity } from './order.js'

// Only ids and quantities are saved. Names, prices and stock always come from the shop.
const store = createSavedList('gurukirpa-cart')

export const useCart = store.use
export const clearCart = () => store.set([])
export const setQuantity = (variantId, quantity) => store.set(changeQuantity(store.get(), variantId, quantity))

export function addToCart(variant) {
  const inCart = store.get().find((line) => line.variant_id === variant.id)?.quantity ?? 0
  store.set(changeQuantity(store.get(), variant.id, Math.min(inCart + 1, variant.stock)))
}

// Whether the cart panel is open.
let open = false
const listeners = new Set()
export function showCart(next) {
  open = next
  listeners.forEach((listener) => listener())
}
export const useCartOpen = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => open,
  )

// Orders placed or looked up on this device: [{ number, phone }]
const orders = createSavedList('gurukirpa-orders')
export const useMyOrders = orders.use
const KEEP = 50
export const rememberOrders = (list) =>
  orders.set([...list.map(({ number, phone }) => ({ number, phone })), ...orders.get().filter((o) => !list.some((n) => n.number === o.number))].slice(0, KEEP))
export const rememberOrder = (number, phone) => rememberOrders([{ number, phone }])
export const forgetOrders = () => orders.set([])
