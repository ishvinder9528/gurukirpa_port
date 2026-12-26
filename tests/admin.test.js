import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canCancel, canRefund, checkProduct, customerMessage, nextStep, ORDER_GROUPS, ordersCsv, readPincodes, sameReference, slugify, summary } from '../src/admin/rules.js'

const order = (over = {}) => ({
  id: '1', number: 'GK1', status: 'pending_payment', payment_status: 'unpaid', fulfilment: 'delivery', customer_name: 'Asha', phone: '9876543210',
  total: 500, upi_ref: null, created_at: '2026-12-26T06:00:00Z', order_items: [], ...over,
})

test('every order state belongs to exactly one group', () => {
  for (const status of ['pending_payment', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'])
    for (const payment_status of status === 'pending_payment' ? ['unpaid', 'submitted'] : ['received', 'refunded'])
      assert.equal(ORDER_GROUPS.filter((g) => g.has(order({ status, payment_status }))).length, 1, status)
})

test('next steps match what the database allows', () => {
  const steps = (fulfilment) => {
    const seen = []
    for (let o = order({ fulfilment }), step; (step = nextStep(o)); o = { ...o, status: step.status }) seen.push(step.status)
    return seen
  }
  assert.deepEqual(steps('delivery'), ['confirmed', 'packed', 'shipped', 'delivered'])
  assert.deepEqual(steps('pickup'), ['confirmed', 'packed', 'delivered'])
  assert.equal(canCancel(order({ status: 'shipped' })), false)
  assert.equal(canRefund(order({ status: 'cancelled', payment_status: 'received' })), true)
  assert.equal(canRefund(order({ status: 'cancelled' })), false)
})

test('a reused UPI reference is found', () => {
  const a = order({ upi_ref: '123456789012' })
  assert.deepEqual(sameReference(a, [a, order({ id: '2', upi_ref: '123456789012' }), order({ id: '3' })]).map((o) => o.id), ['2'])
  assert.deepEqual(sameReference(order(), [order({ id: '2' })]), [])
})

test('sales count received money only, by Indian day', () => {
  const now = Date.parse('2026-12-26T20:00:00Z') // 1:30 am on the 27th in India
  const result = summary(
    [
      order({ payment_status: 'received', created_at: '2026-12-26T19:00:00Z' }),
      order({ payment_status: 'received', created_at: '2026-12-26T10:00:00Z' }),
      order({ payment_status: 'submitted', created_at: '2026-12-26T19:00:00Z' }),
      order({ payment_status: 'received', created_at: '2026-10-01T10:00:00Z' }),
    ],
    [{ visible: true, product_variants: [{ stock: 1 }] }, { visible: false, product_variants: [{ stock: 0 }] }],
    now,
  )
  assert.deepEqual(result, { ordersToday: 2, salesToday: 500, sales30: 1000, lowStock: 1 })
})

test('product checks', () => {
  const good = { name: 'Suit', category_slug: 'suits', price: '1499', sale_price: '', variants: [{ size: 'M', colour: '', stock: '2' }] }
  assert.deepEqual(checkProduct(good), {})
  assert.deepEqual(checkProduct({ ...good, price: '' }), {})
  assert.ok(checkProduct({ ...good, price: '14.50' }).price)
  assert.ok(checkProduct({ ...good, sale_price: '1499' }).sale_price)
  assert.ok(checkProduct({ ...good, price: '', sale_price: '100' }).sale_price)
  assert.ok(checkProduct({ ...good, variants: [] }).variants)
  assert.ok(checkProduct({ ...good, variants: [{ size: 'M', colour: '', stock: '' }] }).variants)
  assert.ok(checkProduct({ ...good, variants: [{ size: 'M', colour: '', stock: '1' }, { size: 'm ', colour: '', stock: '1' }] }).variants)
})

test('web addresses, PIN codes and messages', () => {
  assert.equal(slugify('  Rosé Net Gown (New!) '), 'rose-net-gown-new')
  assert.equal(slugify('सूट'), 'product')
  assert.deepEqual(readPincodes('246701, 2467 246701 abc 0123'), { list: ['246701', '2467', 'abc', '0123'], bad: ['abc', '0123'] })
  assert.match(customerMessage(order({ status: 'shipped', courier: 'India Post', tracking_number: 'E1' })), /sent with India Post\. Tracking number: E1\.\nTrack it here: https:\/\/gurukirpa\.store\/order\/GK1/)
})

test('spreadsheet cells cannot run as formulas', () => {
  const csv = ordersCsv([order({ customer_name: '=HYPERLINK("x")', order_items: [{ quantity: 2, name: 'Suit', colour: 'Red', size: 'M' }] })])
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/)
  assert.match(csv, /"2 x Suit, Red, M"/)
})
