// Plain functions for the admin pages. Tested in tests/admin.test.js.
import { SHOP } from '../data.js'
import { formatPrice } from '../lib/catalogue.js'

export const LOW_STOCK = 2

export const ORDER_GROUPS = [
  { id: 'check', label: 'Check payment', has: (o) => o.status === 'pending_payment' && o.payment_status === 'submitted' },
  { id: 'pack', label: 'To pack', has: (o) => o.status === 'confirmed' },
  { id: 'send', label: 'Packed', has: (o) => o.status === 'packed' },
  { id: 'sent', label: 'Sent', has: (o) => o.status === 'shipped' },
  { id: 'unpaid', label: 'Not paid yet', has: (o) => o.status === 'pending_payment' && o.payment_status === 'unpaid' },
  { id: 'done', label: 'Finished', has: (o) => o.status === 'delivered' },
  { id: 'cancelled', label: 'Cancelled', has: (o) => o.status === 'cancelled' },
]
export const groupOf = (order) => ORDER_GROUPS.find((g) => g.has(order))

// The one thing to do next, or null when the order is finished.
export function nextStep(order) {
  const pickup = order.fulfilment === 'pickup'
  return (
    {
      pending_payment: { status: 'confirmed', label: 'Money received' },
      confirmed: { status: 'packed', label: pickup ? 'Ready to collect' : 'Mark as packed' },
      packed: pickup ? { status: 'delivered', label: 'Mark as collected' } : { status: 'shipped', label: 'Mark as sent' },
      shipped: { status: 'delivered', label: 'Mark as delivered' },
    }[order.status] ?? null
  )
}
export const canCancel = (order) => ['pending_payment', 'confirmed', 'packed'].includes(order.status)
export const canRefund = (order) =>
  ['cancelled', 'delivered'].includes(order.status) && ['submitted', 'received'].includes(order.payment_status)

export const sameReference = (order, orders) =>
  order.upi_ref ? orders.filter((o) => o.id !== order.id && o.upi_ref === order.upi_ref) : []

export function customerMessage(order) {
  const pickup = order.fulfilment === 'pickup'
  const news = {
    pending_payment:
      order.payment_status === 'submitted'
        ? 'We are checking your payment.'
        : `We are waiting for your UPI payment of ${formatPrice(order.total)}.`,
    confirmed: 'We have received your payment. Thank you! We are getting your order ready.',
    packed: pickup ? 'Your order is ready. Please collect it from the shop.' : 'Your order is packed and will be sent soon.',
    shipped: `Your order has been sent${order.courier ? ` with ${order.courier}` : ''}.${order.tracking_number ? ` Tracking number: ${order.tracking_number}.` : ''}`,
    delivered: 'Thank you for shopping with us. We hope you love it!',
    cancelled: order.payment_status === 'refunded' ? 'Your order was cancelled and your payment has been refunded.' : 'Your order has been cancelled.',
  }[order.status]
  return `Hello ${order.customer_name}, this is GuruKirpa Collection about order ${order.number}.\n${news}\nTrack it here: ${SHOP.url}/order/${order.number}`
}

const DAY = 24 * 60 * 60 * 1000
const indianDay = (date) => new Date(date).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
export function summary(orders, products, now = Date.now()) {
  const paid = orders.filter((o) => o.payment_status === 'received')
  const total = (list) => list.reduce((sum, o) => sum + o.total, 0)
  return {
    ordersToday: orders.filter((o) => indianDay(o.created_at) === indianDay(now)).length,
    salesToday: total(paid.filter((o) => indianDay(o.created_at) === indianDay(now))),
    sales30: total(paid.filter((o) => now - new Date(o.created_at) < 30 * DAY)),
    lowStock: products.filter(isLow).length,
  }
}
export const stockOf = (product) => product.product_variants.reduce((sum, v) => sum + v.stock, 0)
export const isLow = (product) => product.visible && product.product_variants.some((v) => v.stock <= LOW_STOCK)

export const slugify = (name, fallback = 'product') =>
  name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '') || fallback

const wholeNumber = (text) => /^\d+$/.test(String(text).trim())
const blank = (value) => String(value ?? '').trim() === ''

export function checkProduct(p) {
  const errors = {}
  if (p.name.trim().length < 2) errors.name = 'Enter the product name'
  if (!p.category_slug) errors.category_slug = 'Choose a category'
  if (!blank(p.price) && !(wholeNumber(p.price) && +p.price > 0)) errors.price = 'Enter whole rupees, such as 1499'
  if (!blank(p.sale_price)) {
    if (!(wholeNumber(p.sale_price) && +p.sale_price > 0)) errors.sale_price = 'Enter whole rupees, such as 1299'
    else if (blank(p.price)) errors.sale_price = 'Enter the normal price too'
    else if (!errors.price && +p.sale_price >= +p.price) errors.sale_price = 'The sale price must be lower than the normal price'
  }
  const seen = new Set()
  for (const v of p.variants) {
    const key = `${v.size.trim().toLowerCase()}|${v.colour.trim().toLowerCase()}`
    if (!wholeNumber(v.stock)) errors.variants = 'Enter a stock number for every row. Use 0 if there is none.'
    else if (seen.has(key)) errors.variants = 'Two rows have the same size and colour'
    seen.add(key)
  }
  if (!p.variants.length) errors.variants = 'Add at least one row, so customers can buy it'
  return errors
}

export function readPincodes(text) {
  const parts = text.split(/[\s,]+/).filter(Boolean)
  return { list: [...new Set(parts)], bad: parts.filter((p) => !/^[1-9]\d{0,5}$/.test(p)) }
}

// Spreadsheet programs run cells that start with these characters as formulas.
const cell = (value) => {
  let text = String(value ?? '')
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}
export function ordersCsv(orders) {
  const columns = ['number', 'created_at', 'status', 'payment_status', 'upi_ref', 'customer_name', 'phone', 'fulfilment', 'address', 'city', 'state', 'pincode', 'items', 'subtotal', 'delivery_charge', 'total', 'courier', 'tracking_number', 'customer_note']
  const rows = orders.map((o) => ({
    ...o,
    items: o.order_items.map((i) => `${i.quantity} x ${[i.name, i.colour, i.size].filter(Boolean).join(', ')}`).join('; '),
  }))
  return '\uFEFF' + [columns, ...rows.map((r) => columns.map((c) => r[c]))].map((r) => r.map(cell).join(',')).join('\r\n')
}
