import { getToken } from '../lib/instagram-token.js'
import { SNAPSHOT_POSTS } from '../lib/instagram-snapshot.js'

// Extra text in the address must not make a new copy, and so a new request.
const ONE_COPY = { 'Netlify-Vary': 'query=none' }
const PROFILE_URL = 'https://www.instagram.com/gurukirpa.13'

const clip = (text = '', n = 140) => {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  return clean.length > n ? `${clean.slice(0, n - 1).trimEnd()}…` : clean
}

const normalizePosts = (items = []) =>
  (items || [])
    .slice(0, 5)
    .map((post) => {
      const type = String(post.media_type || '').toUpperCase()
      return {
        id: post.id,
        url: post.permalink,
        type: type === 'VIDEO' ? 'video' : type === 'CAROUSEL_ALBUM' ? 'carousel' : 'image',
        image: type === 'VIDEO' ? post.thumbnail_url || post.media_url : post.media_url,
        caption: clip(post.caption),
        timestamp: post.timestamp || new Date().toISOString(),
      }
    })

// Behold (behold.so) connects to Instagram for us. Its free plan refreshes once a day and allows 1,200 requests
// a month, so Netlify keeps each answer for 6 hours and shares it between all its servers.
async function fromBehold(address) {
  const response = await fetch(address, { signal: AbortSignal.timeout(8_000) })
  if (!response.ok) throw new Error(`Behold returned ${response.status}`)
  const { posts = [] } = await response.json()
  return posts.slice(0, 5).map((post) => ({
    id: post.id,
    url: post.permalink,
    type: { VIDEO: 'video', CAROUSEL_ALBUM: 'carousel' }[post.mediaType] ?? 'image',
    image: post.sizes?.medium?.mediaUrl ?? post.thumbnailUrl ?? (post.mediaType === 'VIDEO' ? '' : post.mediaUrl),
    caption: clip(post.prunedCaption || post.caption),
    timestamp: post.timestamp,
  }))
}

// The reason goes to the server log only; visitors still get links to recent posts.
function fallback(reason, keepFor = 300) {
  console.error('[instagram] showing saved posts:', reason)
  return Response.json(
    { posts: SNAPSHOT_POSTS, source: 'snapshot', profileUrl: PROFILE_URL, stale: true },
    { headers: { 'Cache-Control': 'public, max-age=60', 'Netlify-CDN-Cache-Control': `public, durable, s-maxage=${keepFor}`, ...ONE_COPY } },
  )
}

export default async function handler() {
  const feed = process.env.BEHOLD_FEED_URL?.trim()
  if (feed) {
    try {
      const posts = await fromBehold(feed)
      if (!posts.length) return fallback('Behold returned no posts', 3600)
      return Response.json(
        { posts, source: 'behold', profileUrl: PROFILE_URL, fetchedAt: new Date().toISOString(), stale: false },
        { headers: { 'Cache-Control': 'public, max-age=300', 'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=21600, stale-while-revalidate=86400', ...ONE_COPY } },
      )
    } catch (error) {
      return fallback(error.message, 3600)
    }
  }

  const token = await getToken()
  if (!token) return fallback('access token is not configured')

  const url = new URL('https://graph.instagram.com/v26.0/me/media')
  url.searchParams.set('fields', 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp')
  url.searchParams.set('limit', '5')
  url.searchParams.set('access_token', token)

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8_000) })
    const data = await response.json()
    if (!response.ok) return fallback(data?.error?.message || `Instagram returned ${response.status}`)

    const posts = normalizePosts(data.data)
    if (!posts.length) return fallback('Instagram returned no posts')

    return Response.json(
      { posts, source: 'graph-api', profileUrl: PROFILE_URL, fetchedAt: new Date().toISOString(), stale: false },
      {
        headers: {
          'Cache-Control': 'public, max-age=300',
          'Netlify-CDN-Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
        },
      },
    )
  } catch (error) {
    return fallback(error.name === 'TimeoutError' ? 'Instagram timed out' : 'could not reach Instagram')
  }
}

export const config = {
  path: '/api/instagram',
}
