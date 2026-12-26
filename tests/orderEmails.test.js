import { afterEach, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { buildEmail, sendOrderEmails } from '../netlify/lib/orderEmails.js'

const ORDER = {
  number: 'GK-TEST1', customer_name: 'Asha <b>', phone: '9876543210', address: '12 Test Street', city: 'Testpur', state: 'Punjab', pincode: '140001',
  fulfilment: 'delivery', subtotal: 2000, delivery_charge: 100, total: 2100, expires_at: '2026-12-27T10:00:00Z', upi_ref: '123456789012',
  courier: 'Test Post', tracking_number: 'T1', items: [{ name: 'Red Suit', size: 'M', colour: 'Red', unit_price: 1000, quantity: 2 }],
}
const due = (id, kind, extra) => ({ id, kind, email: 'buyer@test.local', order: ORDER, ...extra })
const realFetch = globalThis.fetch
const realError = console.error
let calls, waiting, resend, logs

beforeEach(() => {
  Object.assign(process.env, { RESEND_API_KEY: 'mail-key', SUPABASE_SECRET_KEY: 'db-key', ORDER_ALERT_EMAIL: 'owner@test.local' })
  calls = []
  logs = []
  resend = () => Response.json({ id: 'x' })
  console.error = (...args) => logs.push(args.join(' '))
  globalThis.fetch = async (url, options) => {
    const call = { url, headers: options.headers, body: JSON.parse(options.body) }
    calls.push(call)
    if (url.includes('claim_order_emails')) return Response.json(waiting)
    if (url.includes('finish_order_email')) return new Response(null, { status: 204 })
    return resend(call)
  }
})
afterEach(() => {
  globalThis.fetch = realFetch
  console.error = realError
  for (const name of ['RESEND_API_KEY', 'SUPABASE_SECRET_KEY', 'ORDER_ALERT_EMAIL']) delete process.env[name]
})
const sentTo = () => calls.filter((c) => c.url.includes('resend')).map((c) => c.body.to[0])
const finished = () => calls.filter((c) => c.url.includes('finish')).map((c) => c.body.p_id)

test('customer and owner each get their own email', () => {
  const customer = buildEmail(due(1, 'placed'), 'owner@test.local')
  assert.deepEqual(customer.to, ['buyer@test.local'])
  assert.match(customer.html, /Asha &lt;b&gt;/)
  assert.match(customer.text, /₹2,100/)
  assert.match(customer.text, /27 Dec 2026, 3:30/)
  assert.match(customer.text, /gurukirpa\.store\/order\/GK-TEST1/)
  const owner = buildEmail(due(2, 'owner_new'), 'owner@test.local')
  assert.deepEqual([owner.to[0], owner.reply_to], ['owner@test.local', 'buyer@test.local'])
  assert.match(owner.text, /admin\/orders\/GK-TEST1[\s\S]*12 Test Street[\s\S]*9876543210/)
})

test('delivered email: wording for delivery and pickup, with the review link', () => {
  const sent = buildEmail(due(1, 'delivered'), 'o@test.local')
  assert.deepEqual([sent.to[0], sent.subject], ['buyer@test.local', 'Your order GK-TEST1 has been delivered'])
  assert.match(sent.html, /g\.page\/r\//)
  const collected = buildEmail(due(1, 'delivered', { order: { ...ORDER, fulfilment: 'pickup' } }), 'o@test.local')
  assert.match(collected.subject, /collected/)
  assert.doesNotMatch(collected.text, /hasn’t reached/)
})

test('photos have full addresses, and missing details leave no gaps', () => {
  const [item] = ORDER.items
  const items = [{ ...item, image_path: '/images/categories/suits.jpg' }, { ...item, image_path: 'abc-lg.webp' }, { ...item, size: '', colour: '', image_path: null }]
  for (const kind of ['owner_new', 'placed', 'delivered'])
    for (const fulfilment of ['delivery', 'pickup']) {
      const { html, text } = buildEmail(due(1, kind, { order: { ...ORDER, items, fulfilment } }), 'o@test.local')
      assert.match(html, /src="https:\/\/gurukirpa\.store\/images\/categories\/suits\.jpg"/)
      assert.match(html, /src="https:\/\/[^"]+\/products\/abc-sm\.webp"/)
      assert.doesNotMatch(html + text, /undefined|null|NaN/)
      assert.doesNotMatch(html, /<b>/)
    }
})

test('the other steps send no email', () => {
  for (const kind of ['owner_paid', 'confirmed', 'shipped', 'ready', 'cancelled', 'refunded'])
    assert.equal(buildEmail(due(3, kind), 'o@test.local'), null)
})

test('one failed email does not stop the others, and is not marked as sent', async () => {
  waiting = [due(1, 'owner_new'), due(2, 'placed'), due(3, 'placed', { email: null })]
  resend = (call) => (call.body.to[0] === 'owner@test.local' ? Response.json({ name: 'rate_limit_exceeded' }, { status: 429 }) : Response.json({ id: 'x' }))
  assert.equal(await sendOrderEmails(), 1)
  assert.deepEqual(sentTo(), ['owner@test.local', 'buyer@test.local'])
  assert.deepEqual(finished(), [2, 3])
  assert.doesNotMatch(logs.join(), /buyer@|Asha|key/)
})

test('an email that already went out is marked as sent', async () => {
  waiting = [due(7, 'placed')]
  resend = (call) => {
    assert.equal(call.headers['Idempotency-Key'], 'order-email/7')
    return Response.json({ name: 'invalid_idempotent_request' }, { status: 409 })
  }
  await sendOrderEmails()
  assert.deepEqual(finished(), [7])
})

test('without the keys nothing is taken from the list', async () => {
  delete process.env.RESEND_API_KEY
  assert.equal(await sendOrderEmails(), 0)
  assert.equal(calls.length, 0)
})
