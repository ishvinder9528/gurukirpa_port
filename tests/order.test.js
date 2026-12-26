import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cartMessage, changeQuantity, checkDetails, cleanPhone, fillCart, orderSteps, upiLink } from '../src/lib/order.js'

const PRODUCTS = [
  { name: 'Suit', price: 1000, sale_price: 800, product_images: [], product_variants: [{ id: 'a', size: 'M', colour: 'Red', stock: 2 }, { id: 'b', size: 'L', colour: '', stock: 0 }] },
  { name: 'Unpriced', price: null, sale_price: null, product_images: [], product_variants: [{ id: 'c', size: '', colour: '', stock: 5 }] },
]

test('cart quantities stay between 1 and 10, and 0 removes', () => {
  let lines = changeQuantity([], 'a', 1)
  assert.deepEqual(lines, [{ variant_id: 'a', quantity: 1 }])
  lines = changeQuantity(lines, 'a', 99)
  assert.equal(lines[0].quantity, 10)
  assert.deepEqual(changeQuantity(lines, 'a', 0), [])
  assert.deepEqual(changeQuantity(lines, 'a', NaN), [])
})

test('cart uses live prices and explains problems', () => {
  const lines = (...pairs) => pairs.map(([variant_id, quantity]) => ({ variant_id, quantity }))
  const good = fillCart(lines(['a', 2]), PRODUCTS)
  assert.equal(good.subtotal, 1600)
  assert.equal(good.ready, true)
  const bad = fillCart(lines(['a', 3], ['b', 1], ['c', 1], ['gone', 1]), PRODUCTS)
  assert.deepEqual(bad.items.map((i) => i.problem), ['Only 2 left', 'Sold out', 'No longer available', 'No longer available'])
  assert.equal(bad.ready, false)
  assert.equal(fillCart([], PRODUCTS).ready, false)
  assert.match(cartMessage(good), /2 x Suit, Red, M\nTotal before delivery: ₹1,600/)
  assert.doesNotThrow(() => cartMessage(bad))
})

test('phone numbers', () => {
  for (const ok of ['9876543210', '+91 98765-43210', '09876543210', '919876543210']) assert.equal(cleanPhone(ok), '9876543210')
  for (const bad of ['', null, '12345', '5876543210', '98765432101']) assert.equal(cleanPhone(bad), null)
})

test('delivery needs an address, pickup does not', () => {
  const person = { name: 'Asha', phone: '9876543210' }
  assert.deepEqual(checkDetails(person, 'pickup'), {})
  assert.deepEqual(Object.keys(checkDetails(person, 'delivery')), ['address', 'pincode', 'city', 'state'])
  assert.deepEqual(checkDetails({ ...person, address: '12 Main Road', pincode: '246701', city: 'Noorpur', state: 'Uttar Pradesh' }, 'delivery'), {})
})

test('UPI link has the exact amount and no plus signs', () => {
  assert.equal(
    upiLink({ upi_id: 'shop@upi', upi_name: 'GuruKirpa Collection', total: 1899, number: 'GK1' }),
    'upi://pay?pa=shop@upi&pn=GuruKirpa%20Collection&am=1899.00&cu=INR&tn=Order%20GK1',
  )
})

test('pickup orders skip the shipped step', () => {
  assert.equal(orderSteps({ fulfilment: 'pickup', status: 'packed' }).filter((s) => s.done).length, 3)
  assert.equal(orderSteps({ fulfilment: 'pickup', status: 'packed' }).some((s) => s.id === 'shipped'), false)
  assert.equal(orderSteps({ fulfilment: 'delivery', status: 'shipped' }).find((s) => s.current).label, 'Shipped')
})
