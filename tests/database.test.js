// Runs the real migration in a local Postgres, with small stand-ins for Supabase's own tables.
import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'

const ADMIN = randomUUID()
const STRANGER = randomUUID()
const BUYER = randomUUID()
let db, small, large, hidden, unpriced

const as = async (role, sql, params = [], { user = '', ip = '1.1.1.1', headers = {} } = {}) => {
  await db.query(`select set_config('request.jwt.sub', $1, false), set_config('request.headers', $2, false)`, [
    user,
    JSON.stringify({ 'x-forwarded-for': `${ip}, 10.0.0.1`, ...headers }),
  ])
  await db.exec(`set role ${role}`)
  try {
    return (await db.query(sql, params)).rows
  } finally {
    await db.exec('reset role')
  }
}
const admin = (sql, params) => as('authenticated', sql, params, { user: ADMIN })
const one = async (sql, params) => (await db.query(sql, params)).rows[0]
const stock = async (id) => (await one('select stock from product_variants where id = $1', [id])).stock

const CUSTOMER = {
  name: 'Test Customer', phone: '+91 98765-43210', address: '12 Test Street', city: 'Testpur', state: 'Punjab', pincode: '140001',
}
const order = async ({ items, customer = {}, total, fulfilment = 'delivery', id = randomUUID(), ip, user = BUYER } = {}) =>
  (await as('authenticated', 'select place_order($1, $2, $3, $4, $5) as o', [
    id, JSON.stringify(items ?? [{ variant_id: small, quantity: 1 }]), JSON.stringify({ ...CUSTOMER, ...customer }), fulfilment, total,
  ], { ip, user }))[0].o

before(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create schema storage;
    grant usage on schema auth, storage, public to anon, authenticated;
    create table auth.users (id uuid primary key, email text);
    create table auth.identities (user_id uuid, provider text);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant all on storage.objects to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `)
  await db.exec(readFileSync(new URL('../supabase/migrations/0001_shop.sql', import.meta.url), 'utf8'))
  await db.exec(readFileSync(new URL('../supabase/migrations/0002_site_content.sql', import.meta.url), 'utf8'))
  await db.exec(readFileSync(new URL('../supabase/migrations/0002_site_content.sql', import.meta.url), 'utf8'))
  await db.exec(readFileSync(new URL('../supabase/migrations/0003_customer_login.sql', import.meta.url), 'utf8'))
  await db.exec(readFileSync(new URL('../supabase/migrations/0003_customer_login.sql', import.meta.url), 'utf8'))
  for (let i = 0; i < 2; i++) await db.exec(readFileSync(new URL('../supabase/migrations/0004_order_emails.sql', import.meta.url), 'utf8'))
  for (let i = 0; i < 2; i++) await db.exec(readFileSync(new URL('../supabase/migrations/0005_fewer_emails.sql', import.meta.url), 'utf8'))
  for (let i = 0; i < 2; i++) await db.exec(readFileSync(new URL('../supabase/migrations/0006_security.sql', import.meta.url), 'utf8'))
  await db.exec('grant usage on schema public to service_role')
  await db.query("insert into auth.users values ($1, null), ($2, null), ($3, 'buyer@test.local')", [ADMIN, STRANGER, BUYER])
  await db.query('insert into admins values ($1)', [ADMIN])
  await db.query("insert into auth.identities values ($1, 'google'), ($2, 'google'), ($3, 'email')", [BUYER, STRANGER, ADMIN])
})
after(() => db.close())

beforeEach(async () => {
  await db.exec(`
    truncate orders, order_items, products, product_images, product_variants, delivery_zones, private.rate_limits cascade;
    update settings set upi_id = 'shop@upi', free_delivery_above = null, pickup_enabled = true, hold_hours = 24;
    insert into delivery_zones (name, charge, pincode_prefixes) values ('Near', 40, '{246}'), ('Very near', 10, '{2467}');
    insert into delivery_zones (name, charge, states) values ('North', 80, '{Punjab,Haryana}');
    insert into delivery_zones (name, charge, is_default) values ('Rest of India', 120, true);
  `)
  const product = async (slug, price, visible) =>
    (await one(`insert into products (slug, name, category_slug, price, sale_price, visible)
      values ($1, $1, 'gowns', $2, $3, $4) returning id`, [slug, price, price && price - 200, visible])).id
  const variant = async (p, size, n) =>
    (await one('insert into product_variants (product_id, size, stock) values ($1, $2, $3) returning id', [p, size, n])).id
  const gown = await product('gown', 1200, true)
  small = await variant(gown, 'S', 2)
  large = await variant(gown, 'L', 5)
  hidden = await variant(await product('secret', 900, false), 'M', 5)
  unpriced = await variant(await product('ask-us', null, true), 'M', 5)
})

test('seeds the 12 categories', async () => {
  assert.equal((await as('anon', 'select * from categories')).length, 12)
})

test('delivery charge: longest PIN match, then state, then the rest of India', async () => {
  const charge = async (state, pin, subtotal = 100) =>
    (await as('anon', 'select get_delivery_charge($1, $2, $3) as c', [state, pin, subtotal]))[0].c
  assert.equal(await charge('Punjab', '246701'), 10)
  assert.equal(await charge('Uttar Pradesh', '246001'), 40)
  assert.equal(await charge(' punjab ', '140001'), 80)
  assert.equal(await charge('Kerala', '682001'), 120)
  await db.exec('update settings set free_delivery_above = 2000')
  assert.equal(await charge('Kerala', '682001', 2000), 0)
  await db.exec('delete from delivery_zones where is_default')
  assert.equal(await charge('Kerala', '682001', 5000), null)
})

test('an order uses database prices, adds delivery and takes stock', async () => {
  const o = await order({ items: [{ variant_id: small, quantity: 1, price: 1 }, { variant_id: large, quantity: 2 }], total: 3080 })
  assert.equal(o.subtotal, 3000)
  assert.equal(o.total, 3080)
  assert.equal(o.upi_id, 'shop@upi')
  assert.match(o.number, /^GK[0-9A-F]{10}$/)
  assert.equal(await stock(small), 1)
  assert.equal(await stock(large), 3)
  assert.equal((await one('select phone from orders')).phone, '9876543210')
})

test('a wrong total is refused and leaves stock and orders alone', async () => {
  await assert.rejects(order({ total: 1 }), /TOTAL_CHANGED/)
  assert.equal(await stock(small), 2)
  assert.equal((await one('select count(*)::int as n from orders')).n, 0)
})

test('a double tap creates one order', async () => {
  const id = randomUUID()
  const a = await order({ id, total: 1080 })
  const b = await order({ id, total: 1080 })
  assert.equal(a.number, b.number)
  assert.equal(await stock(small), 1)
})

test('stock cannot be oversold, even by splitting lines', async () => {
  await assert.rejects(order({ items: [{ variant_id: small, quantity: 3 }], total: 3080 }), /OUT_OF_STOCK/)
  await assert.rejects(
    order({ items: [{ variant_id: small, quantity: 2 }, { variant_id: small, quantity: 1 }], total: 3080 }), /OUT_OF_STOCK/)
  assert.equal(await stock(small), 2)
})

test('bad items are refused', async () => {
  const bad = (items, error) => assert.rejects(order({ items, total: 1080 }), error)
  await bad([], /BAD_ITEMS/)
  await bad({}, /BAD_ITEMS/)
  await bad([{ variant_id: small, quantity: 0 }], /BAD_QUANTITY/)
  await bad([{ variant_id: large, quantity: 11 }], /BAD_QUANTITY/)
  await bad([{ variant_id: large, quantity: 3 }, { variant_id: large, quantity: -2 }], /BAD_QUANTITY/)
  await bad([{ variant_id: large, quantity: 1 }, { variant_id: large }], /BAD_QUANTITY/)
  await bad([{ variant_id: hidden, quantity: 1 }], /ITEM_UNAVAILABLE/)
  await bad([{ variant_id: unpriced, quantity: 1 }], /ITEM_UNAVAILABLE/)
  await bad([{ variant_id: randomUUID(), quantity: 1 }], /ITEM_UNAVAILABLE/)
  assert.equal(await stock(large), 5)
})

test('bad customer details are refused', async () => {
  const bad = (customer, error) => assert.rejects(order({ customer, total: 1080 }), error)
  await bad({ name: ' ' }, /BAD_NAME/)
  await bad({ phone: '12345' }, /BAD_PHONE/)
  await bad({ address: '' }, /BAD_ADDRESS/)
  await bad({ pincode: '012345' }, /BAD_PINCODE/)
  await bad({ note: 'x'.repeat(301) }, /NOTE_TOO_LONG/)
  await assert.rejects(order({ fulfilment: null, total: 1080 }), /BAD_FULFILMENT/)
})

test('pickup has no delivery charge; no zone or no UPI ID blocks the order', async () => {
  assert.equal((await order({ fulfilment: 'pickup', customer: { address: '' }, total: 1000 })).total, 1000)
  await db.exec('delete from delivery_zones')
  await assert.rejects(order({ total: 1080 }), /NO_DELIVERY/)
  await db.exec('update settings set upi_id = null')
  await assert.rejects(order({ total: 1080 }), /PAYMENTS_NOT_READY/)
})

test('one phone can hold only 3 unpaid orders', async () => {
  const items = [{ variant_id: large, quantity: 1 }]
  for (let i = 0; i < 3; i++) await order({ items, total: 1080, ip: `2.2.2.${i}` })
  await assert.rejects(order({ items, total: 1080, ip: '3.3.3.3' }), /TOO_MANY_ORDERS/)
})

test('unpaid orders expire and return stock once; submitted payments do not expire', async () => {
  const unpaid = await order({ total: 1080 })
  const paid = await order({ total: 1080, customer: { phone: '9000000001' } })
  await as('anon', 'select submit_payment($1, $2, $3)', [paid.number, '9000000001', '123456789012'])
  await db.exec(`update orders set expires_at = now() - interval '1 minute'`)
  await as('anon', 'select housekeeping()')
  await as('anon', 'select housekeeping()')
  assert.equal(await stock(small), 1)
  assert.equal((await one('select status from orders where number = $1', [unpaid.number])).status, 'cancelled')
  assert.equal((await one('select status from orders where number = $1', [paid.number])).status, 'pending_payment')
})

test('tracking needs the matching phone, hides the address and is rate limited', async () => {
  const o = await order({ total: 1080 })
  const track = async (phone, ip) => (await as('anon', 'select track_order($1, $2) as o', [o.number.toLowerCase(), phone], { ip }))[0].o
  assert.equal((await track('09876543210')).number, o.number)
  assert.equal(await track('9000000000'), null)
  assert.doesNotMatch(JSON.stringify(await track('9876543210')), /Test Street|140001|9876543210/)
  for (let i = 0; i < 60; i++) await track('9000000000')
  assert.equal((await track('9876543210')).error, 'TOO_MANY_TRIES')
})

test('payment reference: valid number only, matching phone only, not after confirmation', async () => {
  const o = await order({ total: 1080 })
  const pay = async (phone, ref) => (await as('anon', 'select submit_payment($1, $2, $3) as o', [o.number, phone, ref]))[0].o
  assert.equal((await pay('9876543210', 'abc')).error, 'BAD_REFERENCE')
  assert.equal((await pay('9000000000', '123456789012')).error, 'NOT_WAITING_FOR_PAYMENT')
  assert.equal((await pay('9876543210', '1234 5678 9012')).payment_status, 'submitted')
  await admin(`select admin_set_order_status(id, 'confirmed') from orders`)
  assert.equal((await pay('9876543210', '999999999999')).error, 'NOT_WAITING_FOR_PAYMENT')
})

test('order steps go forward only, and cancelling returns stock once', async () => {
  await order({ total: 1080 })
  const { id } = await one('select id from orders')
  const set = (status, ...rest) => admin('select admin_set_order_status($1, $2, $3, $4)', [id, status, rest[0] ?? null, rest[1] ?? null])
  await assert.rejects(set('shipped'), /BAD_STATUS_CHANGE/)
  await assert.rejects(set('nonsense'), /BAD_STATUS_CHANGE/)
  await set('confirmed')
  assert.equal((await one('select payment_status from orders')).payment_status, 'received')
  await set('packed')
  await set('cancelled')
  assert.equal(await stock(small), 2)
  await assert.rejects(set('cancelled'), /BAD_STATUS_CHANGE/)
  await admin('select admin_mark_refunded($1)', [id])
  assert.equal(await stock(small), 2)
})

test('visitors and signed-in strangers cannot read orders or change the shop', async () => {
  await order({ total: 1080 })
  for (const run of [(s) => as('anon', s), (s) => as('authenticated', s, [], { user: STRANGER })]) {
    for (const table of ['orders', 'order_items', 'admins']) {
      assert.equal((await run(`select * from ${table}`).catch(() => [])).length, 0, table)
    }
    await assert.rejects(run(`insert into products (slug, name, category_slug) values ('hack', 'hack', 'gowns')`))
    await assert.rejects(run(`insert into storage.objects (bucket_id, name) values ('products', 'x')`))
    await assert.rejects(run(`insert into admins values ('${STRANGER}')`), /permission denied/)
    await assert.rejects(run(`update orders set total = 1`), /permission denied/)
    await assert.rejects(run(`select admin_set_order_status(gen_random_uuid(), 'confirmed')`), /NOT_ALLOWED|permission denied/)
    await assert.rejects(run(`select private.cancel_expired()`), /permission denied/)
    await assert.rejects(run(`select * from private.rate_limits`), /permission denied/)
    await run('update products set price = 1').catch(() => {})
    await run(`update settings set upi_id = 'thief@upi'`).catch(() => {})
    await run('delete from delivery_zones').catch(() => {})
    assert.deepEqual((await run('select slug from products order by slug')).map((p) => p.slug), ['ask-us', 'gown'])
    assert.equal((await run('select * from product_variants')).length, 3)
  }
  assert.equal((await one('select upi_id from settings')).upi_id, 'shop@upi')
  assert.equal((await one(`select price from products where slug = 'gown'`)).price, 1200)
  assert.equal((await one('select count(*)::int as n from delivery_zones')).n, 4)
})

test('the admin can manage the shop and see orders', async () => {
  await order({ total: 1080 })
  assert.equal((await admin('select public.is_admin() as yes'))[0].yes, true)
  assert.equal((await admin('select * from products')).length, 3)
  assert.equal((await admin('select * from orders')).length, 1)
  await admin(`insert into products (slug, name, category_slug, price) values ('new', 'New', 'jeans', 500)`)
  await admin(`update settings set free_delivery_above = 999`)
  await admin(`insert into storage.objects (bucket_id, name) values ('products', 'x.webp')`)
  await assert.rejects(admin(`update orders set total = 1`), /permission denied/)
})

test('only admins change the website content', async () => {
  const change = `update site_content set content = '{"address":"Main Road"}' returning id`
  await assert.rejects(as('anon', change), /permission denied/)
  assert.equal((await as('authenticated', change, [], { user: STRANGER })).length, 0)
  assert.equal((await admin(change)).length, 1)
  assert.equal((await as('anon', 'select content from site_content'))[0].content.address, 'Main Road')
  await assert.rejects(admin('insert into site_content default values'), /permission denied/)
  await assert.rejects(admin(`update site_content set content = '[]'`), /check constraint/)
})

test('ordering needs a login, and customers see only their own orders', async () => {
  const items = JSON.stringify([{ variant_id: small, quantity: 1 }])
  const call = 'select place_order($1, $2, $3, $4, $5)'
  await assert.rejects(as('anon', call, [randomUUID(), items, JSON.stringify(CUSTOMER), 'delivery', 1080]), /LOGIN_REQUIRED/)
  for (const role of ['anon', 'authenticated'])
    await assert.rejects(as(role, call.replace('place_order', 'private.create_order'), [randomUUID(), items, JSON.stringify(CUSTOMER), 'delivery', 1080], { user: BUYER }), /permission denied/)
  assert.equal(await stock(small), 2)

  const id = randomUUID()
  const o = await order({ id, total: 1080 })
  await assert.rejects(order({ id, total: 1080, user: STRANGER }), /BAD_REQUEST/)
  const mine = async (user) => (await as('authenticated', 'select my_orders() as o', [], { user }))[0].o
  assert.deepEqual((await mine(BUYER)).map((x) => [x.number, x.phone, x.items.length]), [[o.number, '9876543210', 1]])
  assert.deepEqual(await mine(STRANGER), [])
  await assert.rejects(as('anon', 'select my_orders()'), /permission denied/)
})

test('one login can hold only 3 unpaid orders, whatever phone number is used', async () => {
  const items = [{ variant_id: large, quantity: 1 }]
  const next = (n) => order({ items, total: 1080, customer: { phone: `900000000${n}` } })
  for (let i = 0; i < 3; i++) await next(i)
  await assert.rejects(next(3), /TOO_MANY_ORDERS/)
  await db.exec("update orders set payment_status = 'submitted'")
  assert.ok((await next(3)).number)
})

test('order emails: only when placed and delivered, handed over once, retried until reported sent', async () => {
  const claim = async () => (await as('service_role', 'select claim_order_emails() as e'))[0].e
  const kinds = (list) => list.map((e) => e.kind).sort().join()
  const placed = await order({ total: 1080 })
  const { id } = await one('select id from orders where number = $1', [placed.number])
  const first = await claim()
  assert.equal(kinds(first), 'owner_new,placed')
  assert.equal(first[0].email, 'buyer@test.local')
  assert.equal(first[0].order.address, '12 Test Street')
  assert.equal(first[0].order.items.length, 1)
  assert.equal((await claim()).length, 0, 'not handed over twice')
  await as('service_role', 'select finish_order_email($1)', [first[0].id])
  await db.exec("update private.order_emails set claimed_at = now() - interval '11 minutes'")
  assert.deepEqual((await claim()).map((e) => e.id), [first[1].id], 'only the unsent one comes back')

  for (const ref of ['123456789012', '123456789013'])
    await as('anon', 'select submit_payment($1, $2, $3)', [placed.number, CUSTOMER.phone, ref])
  for (const step of ['confirmed', 'packed', 'shipped']) await admin("select admin_set_order_status($1, $2, 'Test Post', 'T1')", [id, step])
  assert.equal((await claim()).length, 0, 'no email for the steps in between')
  await admin("select admin_set_order_status($1, 'delivered')", [id])
  assert.equal(kinds(await claim()), 'delivered')
  await admin('select admin_mark_refunded($1)', [id])
  assert.equal((await claim()).length, 0)
})

test('only the server can read or finish order emails', async () => {
  await order({ total: 1080 })
  for (const role of ['anon', 'authenticated']) {
    await assert.rejects(as(role, 'select claim_order_emails()', [], { user: ADMIN }), /permission denied/)
    await assert.rejects(as(role, 'select finish_order_email(1)', [], { user: ADMIN }), /permission denied/)
    await assert.rejects(as(role, 'select * from private.order_emails', [], { user: ADMIN }), /permission denied/)
  }
})

test('only Google logins can order; the admin may too', async () => {
  const mailOnly = randomUUID()
  await db.query("insert into auth.users values ($1, 'mail@test.local')", [mailOnly])
  await db.query("insert into auth.identities values ($1, 'email')", [mailOnly])
  await assert.rejects(order({ total: 1080, user: mailOnly }), /LOGIN_REQUIRED/)
  assert.ok((await order({ total: 1080, user: ADMIN })).number)
})

test('made-up payment references do not allow endless orders', async () => {
  const items = [{ variant_id: large, quantity: 1 }]
  await db.exec('update product_variants set stock = 100')
  const next = (n) => order({ items, total: 1080, customer: { phone: `90000000${10 + n}` }, ip: `4.4.4.${n}` })
  for (let i = 0; i < 6; i++) {
    await next(i)
    await db.exec("update orders set payment_status = 'submitted'")
  }
  await assert.rejects(next(6), /TOO_MANY_ORDERS/)
  await db.exec("update orders set status = 'confirmed'")
  for (let i = 6; i < 15; i++) {
    await next(i)
    await db.exec("update orders set status = 'confirmed'")
  }
  await assert.rejects(next(15), /TOO_MANY_ORDERS/, 'no more than 15 a day')
})

test('changing the x-forwarded-for header does not reset the attempt limit', async () => {
  const track = async (n) =>
    (await as('anon', "select track_order($1, '9876543210') as o", [`GK${n}`], { ip: `5.5.5.${n}`, headers: { 'cf-connecting-ip': '6.6.6.6' } }))[0].o
  for (let i = 0; i < 60; i++) assert.equal(await track(i), null)
  assert.equal((await track(60)).error, 'TOO_MANY_TRIES')
})
