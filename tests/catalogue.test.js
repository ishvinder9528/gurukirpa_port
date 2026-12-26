import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterProducts, formatPrice, homePicks, isSoldOut, relatedTo, sizesOf } from '../src/lib/catalogue.js'

const product = (id, over = {}) => ({
  id, name: id, category_slug: 'suits', description: '', fabric: null, stitching: null, price: 1000, sale_price: null, featured: false,
  product_variants: [{ size: 'M', colour: 'Red', stock: 1 }], ...over,
})
const ids = (list) => list.map((p) => p.id)

const ALL = [
  product('anarkali', { fabric: 'Georgette', price: 2500, sale_price: 1900 }),
  product('shawl', { category_slug: 'stoles-shawls', price: 400, product_variants: [{ size: '', colour: 'Blue', stock: 3 }] }),
  product('ask', { price: null }),
  product('gone', { price: 700, product_variants: [{ size: 'L', colour: 'Red', stock: 0 }, { size: 'M', colour: 'Blue', stock: 0 }] }),
]

test('prices use Indian grouping', () => assert.equal(formatPrice(125000), '₹1,25,000'))

test('sizes sort small to large, numbers after letters', () => {
  const sizes = ['XL', '34', 'S', 'Free Size', '32', 'M', '', 'S']
  assert.deepEqual(sizesOf(sizes.map((size) => ({ size }))), ['S', 'M', 'XL', 'Free Size', '32', '34'])
})

test('search matches every word across name, fabric, category and colour', () => {
  assert.deepEqual(ids(filterProducts(ALL, { q: ' RED georgette ' })), ['anarkali'])
  assert.deepEqual(ids(filterProducts(ALL, { q: 'stoles blue' })), ['shawl'])
  assert.deepEqual(ids(filterProducts(ALL, { q: 'blue georgette' })), [])
})

test('price filter uses the sale price and leaves out unpriced products', () => {
  assert.deepEqual(ids(filterProducts(ALL, { price: '1001-2000' })), ['anarkali'])
  assert.deepEqual(ids(filterProducts(ALL, { price: '0-500' })), ['shawl'])
})

test('size and colour must be in stock together', () => {
  const split = product('split', { product_variants: [{ size: 'M', colour: 'Red', stock: 0 }, { size: 'M', colour: 'Blue', stock: 1 }, { size: 'L', colour: 'Red', stock: 1 }] })
  assert.deepEqual(ids(filterProducts([split], { size: 'M', colour: 'Red' })), [])
  assert.deepEqual(ids(filterProducts([split], { size: 'M', colour: 'Blue' })), ['split'])
  assert.deepEqual(ids(filterProducts(ALL, { size: 'L' })), [])
})

test('sorting by price puts unpriced products last and does not change the original list', () => {
  assert.deepEqual(ids(filterProducts(ALL, { sort: 'low' })), ['shawl', 'gone', 'anarkali', 'ask'])
  assert.deepEqual(ids(filterProducts(ALL, { sort: 'high' })), ['anarkali', 'gone', 'shawl', 'ask'])
  assert.equal(ALL[0].id, 'anarkali')
})

test('home shows featured first and sold out last; related skips itself and sold out', () => {
  const featured = product('star', { featured: true })
  assert.deepEqual(ids(homePicks([...ALL, featured], 5)), ['star', 'anarkali', 'shawl', 'ask', 'gone'])
  assert.deepEqual(ids(relatedTo(ALL[0], ALL)), ['ask'])
  assert.equal(isSoldOut(product('none', { product_variants: [] })), true)
})
