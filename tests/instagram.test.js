import { afterEach, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import handler from '../netlify/functions/instagram.js'
import { getToken, refreshToken } from '../netlify/lib/instagram-token.js'

const realFetch = globalThis.fetch
const realError = console.error
let logs

const memoryStore = () => {
  const data = new Map()
  return () => ({
    get: async (key) => data.get(key) ?? null,
    setJSON: async (key, value) => void data.set(key, value),
  })
}

beforeEach(() => {
  logs = []
  console.error = (...args) => logs.push(args.join(' '))
  process.env.INSTAGRAM_ACCESS_TOKEN = 'env-token'
})
afterEach(() => {
  globalThis.fetch = realFetch
  console.error = realError
  delete process.env.INSTAGRAM_ACCESS_TOKEN
  delete process.env.BEHOLD_FEED_URL
})

test('returns live posts', async () => {
  globalThis.fetch = async () =>
    Response.json({ data: [{ id: '1', media_type: 'VIDEO', thumbnail_url: 'thumb', media_url: 'video', permalink: 'link' }] })
  const body = await (await handler()).json()
  assert.equal(body.stale, false)
  assert.equal(body.posts[0].image, 'thumb')
})

test('an invalid token gives saved posts and hides the reason from visitors', async () => {
  globalThis.fetch = async () => Response.json({ error: { message: 'session invalidated' } }, { status: 400 })
  const response = await handler()
  const text = await response.text()
  assert.equal(response.status, 200)
  assert.equal(JSON.parse(text).posts.length, 5)
  assert.equal(JSON.parse(text).stale, true)
  assert.doesNotMatch(text, /session invalidated/)
  assert.match(logs.join(), /session invalidated/)
})

test('a missing token or a network failure gives saved posts', async () => {
  globalThis.fetch = async () => { throw new Error('offline') }
  assert.equal((await (await handler()).json()).source, 'snapshot')
  delete process.env.INSTAGRAM_ACCESS_TOKEN
  assert.equal((await (await handler()).json()).source, 'snapshot')
})

test('a renewed token is used until a new env token is pasted', async () => {
  const store = memoryStore()
  globalThis.fetch = async (url) => {
    assert.equal(new URL(url).searchParams.get('access_token'), 'env-token')
    return Response.json({ access_token: 'renewed', expires_in: 5184000 })
  }
  await refreshToken(store)
  assert.equal(await getToken(store), 'renewed')
  process.env.INSTAGRAM_ACCESS_TOKEN = 'pasted-later'
  assert.equal(await getToken(store), 'pasted-later')
})

test('a failed renewal keeps the current token', async () => {
  const store = memoryStore()
  globalThis.fetch = async () => Response.json({ error: { message: 'expired' } }, { status: 400 })
  await assert.rejects(refreshToken(store), /expired/)
  assert.equal(await getToken(store), 'env-token')
})

test('a Behold feed is used first, and a failure gives saved posts', async () => {
  process.env.BEHOLD_FEED_URL = 'https://feeds.behold.so/test'
  globalThis.fetch = async (url) => {
    assert.equal(url, 'https://feeds.behold.so/test')
    return Response.json({ posts: [{ id: '1', permalink: 'link', mediaType: 'VIDEO', mediaUrl: null, sizes: { medium: { mediaUrl: 'medium' } }, caption: 'New suits #sale', prunedCaption: 'New suits' }] })
  }
  const response = await handler()
  assert.match(response.headers.get('netlify-cdn-cache-control'), /durable, s-maxage=21600/)
  const [post] = (await response.json()).posts
  assert.deepEqual([post.type, post.image, post.caption], ['video', 'medium', 'New suits'])
  globalThis.fetch = async () => new Response('', { status: 429 })
  assert.equal((await (await handler()).json()).source, 'snapshot')
})
