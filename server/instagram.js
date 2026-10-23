// Server-side Instagram feed loader. Tokens live ONLY in environment variables.
// Priority: 1) Instagram Graph API  2) Apify provider  3) last-known snapshot (stale)
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const PROFILE_URL = 'https://www.instagram.com/gurukirpa.13'

let cache = { at: 0, payload: null }

const limit = () => Math.min(Math.max(Number(process.env.INSTAGRAM_POST_LIMIT) || 5, 1), 12)
const ttlMs = () => (Number(process.env.INSTAGRAM_CACHE_MINUTES) || 30) * 60 * 1000

const clip = (text = '', n = 140) => {
  const clean = String(text).replace(/\s+/g, ' ').trim()
  return clean.length > n ? clean.slice(0, n - 1).trimEnd() + '…' : clean
}

async function fromGraphApi() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN
  if (!token) return null
  const fields = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp'
  const userId = process.env.INSTAGRAM_USER_ID
  const base = userId
    ? `https://graph.facebook.com/v21.0/${userId}/media`
    : 'https://graph.instagram.com/me/media'
  const url = `${base}?fields=${fields}&limit=${limit()}&access_token=${encodeURIComponent(token)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Graph API ${res.status}`)
  const json = await res.json()
  return (json.data || []).slice(0, limit()).map((p) => ({
    id: p.id,
    url: p.permalink,
    type: p.media_type === 'VIDEO' ? 'video' : p.media_type === 'CAROUSEL_ALBUM' ? 'carousel' : 'image',
    image: p.media_type === 'VIDEO' ? p.thumbnail_url : p.media_url,
    caption: clip(p.caption),
    timestamp: p.timestamp,
  }))
}

async function fromApify() {
  const token = process.env.APIFY_TOKEN
  if (!token) return null
  const username = process.env.INSTAGRAM_USERNAME || 'gurukirpa.13'
  const res = await fetch(
    `https://api.apify.com/v2/acts/apify~instagram-post-scraper/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: [username], resultsLimit: limit(), skipPinnedPosts: true }),
    },
  )
  if (!res.ok) throw new Error(`Apify ${res.status}`)
  const items = await res.json()
  return items
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit())
    .map((p) => ({
      id: p.id || p.shortCode,
      url: p.url,
      type: String(p.type || '').toLowerCase() === 'video' ? 'video' : 'image',
      image: p.displayUrl,
      caption: clip(p.caption),
      timestamp: p.timestamp,
    }))
}

async function fromSnapshot() {
  const raw = await readFile(path.join(here, 'snapshot.json'), 'utf8')
  const snap = JSON.parse(raw)
  return { posts: snap.posts.slice(0, limit()), stale: true, fetchedAt: snap.fetchedAt }
}

export async function getInstagramFeed() {
  if (cache.payload && Date.now() - cache.at < ttlMs()) return cache.payload

  for (const [source, loader] of [
    ['graph-api', fromGraphApi],
    ['apify', fromApify],
  ]) {
    try {
      const posts = await loader()
      if (posts && posts.length) {
        cache = {
          at: Date.now(),
          payload: { posts, source, stale: false, profileUrl: PROFILE_URL, fetchedAt: new Date().toISOString() },
        }
        return cache.payload
      }
    } catch (err) {
      console.error(`[instagram] ${source} failed:`, err.message)
    }
  }

  // Nothing live available: serve last-known snapshot, flagged as stale (shorter cache).
  try {
    const snap = await fromSnapshot()
    const payload = { ...snap, source: 'snapshot', profileUrl: PROFILE_URL }
    cache = { at: Date.now() - ttlMs() + 2 * 60 * 1000, payload }
    return payload
  } catch {
    return { posts: [], source: 'none', stale: true, profileUrl: PROFILE_URL }
  }
}
