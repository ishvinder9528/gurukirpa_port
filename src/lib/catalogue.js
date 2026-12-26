// Plain functions for prices, filters and sorting. Tested in tests/catalogue.test.js.
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export const formatPrice = (amount) => rupees.format(amount)

export const priceOf = (product) => product.sale_price ?? product.price
export const isSoldOut = (product) => !product.product_variants.some((v) => v.stock > 0)

export const PRICE_RANGES = [
  { id: '0-500', label: 'Up to ₹500', min: 0, max: 500 },
  { id: '501-1000', label: '₹501 to ₹1,000', min: 501, max: 1000 },
  { id: '1001-2000', label: '₹1,001 to ₹2,000', min: 1001, max: 2000 },
  { id: '2001', label: 'Above ₹2,000', min: 2001, max: Infinity },
]

export const SORTS = [
  { id: 'new', label: 'Newest first' },
  { id: 'low', label: 'Price: low to high' },
  { id: 'high', label: 'Price: high to low' },
]

const SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'XXXL', '3XL', '4XL', '5XL', 'FREE SIZE']
const sizeRank = (size) => {
  const known = SIZES.indexOf(size.toUpperCase())
  return known >= 0 ? known : 100 + (parseFloat(size) || 900)
}
const unique = (values) => [...new Set(values.filter(Boolean))]

export const sizesOf = (variants) => unique(variants.map((v) => v.size)).sort((a, b) => sizeRank(a) - sizeRank(b))
export const coloursOf = (variants) => unique(variants.map((v) => v.colour)).sort((a, b) => a.localeCompare(b))

export function filterProducts(products, { categories, q = '', size, colour, price, sort } = {}) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const range = PRICE_RANGES.find((r) => r.id === price)

  const found = products.filter((p) => {
    if (categories && !categories.includes(p.category_slug)) return false
    const text = [p.name, p.category_slug.replaceAll('-', ' '), p.fabric, p.stitching, p.description, ...coloursOf(p.product_variants)]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    if (!words.every((word) => text.includes(word))) return false
    // Size and colour must be available together, in stock.
    if ((size || colour) && !p.product_variants.some((v) => v.stock > 0 && (!size || v.size === size) && (!colour || v.colour === colour)))
      return false
    if (range && !(priceOf(p) != null && priceOf(p) >= range.min && priceOf(p) <= range.max)) return false
    return true
  })

  if (sort === 'low' || sort === 'high') {
    const direction = sort === 'low' ? 1 : -1
    // Products without a price go last either way.
    found.sort((a, b) => {
      const [x, y] = [priceOf(a), priceOf(b)]
      if (x == null || y == null) return (x == null) - (y == null)
      return (x - y) * direction
    })
  }
  return found
}

export const homePicks = (products, count = 8) =>
  [...products].sort((a, b) => isSoldOut(a) - isSoldOut(b) || b.featured - a.featured).slice(0, count)

export const relatedTo = (product, products, count = 4) =>
  products.filter((p) => p.id !== product.id && p.category_slug === product.category_slug && !isSoldOut(p)).slice(0, count)
