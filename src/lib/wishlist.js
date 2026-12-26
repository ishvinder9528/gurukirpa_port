import { createSavedList } from './savedStore.js'

// Saved on this device only, as a list of product ids.
const store = createSavedList('gurukirpa-wishlist')

export const useWishlist = store.use

export function toggleWishlist(id) {
  const ids = store.get()
  store.set(ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids])
}
