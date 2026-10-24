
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

export default async function handler() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN

  if (!token) {
    return Response.json(
      {
        posts: [],
        error: 'Instagram access token is not configured',
        profileUrl: PROFILE_URL,
        stale: true,
      },
      { status: 500 },
    )
  }

  const url = new URL('https://graph.instagram.com/v26.0/me/media')

  url.searchParams.set('fields', 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp')
  url.searchParams.set('limit', '5')
  url.searchParams.set('access_token', token)

  try {
    const response = await fetch(url)
    const data = await response.json()

    if (!response.ok) {
      return Response.json(
        {
          posts: [],
          error: data?.error?.message || 'Unable to fetch Instagram posts',
          profileUrl: PROFILE_URL,
          stale: true,
        },
        { status: response.status },
      )
    }

    return Response.json({
      posts: normalizePosts(data.data || []),
      source: 'graph-api',
      profileUrl: PROFILE_URL,
      fetchedAt: new Date().toISOString(),
      stale: false,
    })
  } catch {
    return Response.json(
      {
        posts: [],
        error: 'Unable to connect to Instagram API',
        profileUrl: PROFILE_URL,
        stale: true,
      },
      { status: 502 },
    )
  }
}

export const config = {
  path: '/api/instagram',
}
