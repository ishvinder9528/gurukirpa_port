// Plain functions for the cart, checkout and orders. Tested in tests/order.test.js.
// The database checks everything again; these only give quick, friendly answers.
import { formatPrice, priceOf } from './catalogue.js'

export const MAX_QUANTITY = 10

export const STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
]

export function changeQuantity(lines, variantId, quantity) {
  const next = Math.min(Math.max(Math.trunc(quantity) || 0, 0), MAX_QUANTITY)
  if (next === 0) return lines.filter((l) => l.variant_id !== variantId)
  if (lines.some((l) => l.variant_id === variantId))
    return lines.map((l) => (l.variant_id === variantId ? { ...l, quantity: next } : l))
  return [...lines, { variant_id: variantId, quantity: next }]
}

// Joins the saved cart with live products. `problem` explains why a line can't be ordered.
export function fillCart(lines, products) {
  const items = lines.map((line) => {
    const product = products.find((p) => p.product_variants.some((v) => v.id === line.variant_id))
    const variant = product?.product_variants.find((v) => v.id === line.variant_id)
    const unitPrice = product ? priceOf(product) : null
    let problem = null
    if (!product || unitPrice == null) problem = 'No longer available'
    else if (variant.stock === 0) problem = 'Sold out'
    else if (variant.stock < line.quantity) problem = `Only ${variant.stock} left`
    return { ...line, product, variant, unitPrice, problem }
  })
  return {
    items,
    count: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotal: items.reduce((sum, i) => sum + (i.unitPrice ?? 0) * i.quantity, 0),
    ready: items.length > 0 && items.every((i) => !i.problem),
  }
}

export const cleanPhone = (text) =>
  String(text ?? '').replace(/[\s()-]/g, '').match(/^(?:\+?91|0)?([6-9][0-9]{9})$/)?.[1] ?? null

export const isPincode = (text) => /^[1-9][0-9]{5}$/.test(text)

// Returns { field: message } for everything that needs fixing.
export function checkDetails(details, fulfilment) {
  const has = (name, least) => (details[name] ?? '').trim().length >= least
  const errors = {}
  if (!has('name', 2)) errors.name = 'Enter your name'
  if (!cleanPhone(details.phone)) errors.phone = 'Enter a 10-digit mobile number'
  if (fulfilment === 'delivery') {
    if (!has('address', 8)) errors.address = 'Enter your house number, street and area'
    if (!isPincode((details.pincode ?? '').trim())) errors.pincode = 'Enter a 6-digit PIN code'
    if (!has('city', 2)) errors.city = 'Enter your town or city'
    if (!STATES.includes(details.state)) errors.state = 'Choose your state'
  }
  return errors
}

const MESSAGES = {
  LOGIN_REQUIRED: 'Please sign in again to place your order.',
  LOGIN_NOT_READY: 'Google sign-in isn’t open yet. Please order on WhatsApp for now.',
  LOGIN_FAILED: 'Google sign-in didn’t finish. Please try again.',
  NETWORK: 'We couldn’t reach the shop. Check your connection and try again. You won’t be charged or ordered twice.',
  PAYMENTS_NOT_READY: 'Online payment isn’t open yet. Please order on WhatsApp for now.',
  TOO_MANY_ORDERS: 'You already have unpaid orders waiting. Pay for one of those first, or message us on WhatsApp.',
  TOO_MANY_TRIES: 'Too many tries. Please wait an hour, or message us on WhatsApp.',
  ITEM_UNAVAILABLE: 'Something in your cart is no longer available. Please check your cart.',
  OUT_OF_STOCK: 'Something in your cart just sold out. Please check your cart.',
  TOTAL_CHANGED: 'A price or delivery charge has changed. Check the new total, then place the order again.',
  NO_DELIVERY: 'We don’t deliver to this PIN code yet. Message us on WhatsApp and we’ll try to help.',
  BAD_FULFILMENT: 'Shop pickup isn’t available right now. Please choose delivery.',
  BAD_NAME: 'Please check your name.',
  BAD_PHONE: 'Please check your mobile number.',
  BAD_ADDRESS: 'Please check your address.',
  BAD_PINCODE: 'Please check your PIN code.',
  NOTE_TOO_LONG: 'Your note is too long. Please keep it under 300 letters.',
  BAD_REFERENCE: 'Enter the 12-digit UPI reference number from your payment app.',
  NOT_WAITING_FOR_PAYMENT: 'This order isn’t waiting for payment any more. Refresh to see its status.',
}
export const messageFor = (code) => MESSAGES[code] ?? 'Something went wrong. Please try again, or message us on WhatsApp.'

export function upiLink({ upi_id, upi_name, total, number }) {
  const fields = { pa: upi_id, pn: upi_name, am: total.toFixed(2), cu: 'INR', tn: `Order ${number}` }
  // UPI apps want %20 for spaces, not +, and some don't understand an encoded @ in the UPI ID.
  const query = Object.entries(fields).map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
  return `upi://pay?${query.join('&').replace('%40', '@')}`
}

const line = (name, size, colour, quantity) => `${quantity} x ${[name, colour, size].filter(Boolean).join(', ')}`

export const cartMessage = ({ items, subtotal }) =>
  [
    'Hello GuruKirpa Collection, I would like to order:',
    ...items.filter((i) => i.product).map((i) => line(i.product.name, i.variant.size, i.variant.colour, i.quantity)),
    `Total before delivery: ${formatPrice(subtotal)}`,
  ].join('\n')

export const orderMessage = (order) =>
  [
    `Hello GuruKirpa Collection, this is about my order ${order.number}.`,
    ...order.items.map((i) => line(i.name, i.size, i.colour, i.quantity)),
    `Total: ${formatPrice(order.total)}`,
    order.payment_status === 'submitted' ? 'I have paid by UPI.' : '',
  ]
    .filter(Boolean)
    .join('\n')

// One short line for a list of orders.
export function orderStatus({ status, payment_status, fulfilment }) {
  if (status === 'pending_payment') return payment_status === 'submitted' ? 'Checking payment' : 'Waiting for payment'
  if (status === 'cancelled') return payment_status === 'refunded' ? 'Refunded' : 'Cancelled'
  const pickup = fulfilment === 'pickup'
  return { confirmed: 'Payment received', packed: pickup ? 'Ready to collect' : 'Packed', shipped: 'On its way', delivered: pickup ? 'Collected' : 'Delivered' }[status]
}

// What the customer sees for each stage.
export function orderSteps(order) {
  const pickup = order.fulfilment === 'pickup'
  const steps = [
    { id: 'pending_payment', label: 'Order placed' },
    { id: 'confirmed', label: 'Payment received' },
    { id: 'packed', label: pickup ? 'Ready to collect' : 'Packed' },
    ...(pickup ? [] : [{ id: 'shipped', label: 'Shipped' }]),
    { id: 'delivered', label: pickup ? 'Collected' : 'Delivered' },
  ]
  const reached = steps.findIndex((s) => s.id === order.status)
  return steps.map((s, i) => ({ ...s, done: i <= reached, current: i === reached }))
}
