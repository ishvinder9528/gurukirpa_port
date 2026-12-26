// The Instagram token comes from INSTAGRAM_ACCESS_TOKEN. A weekly job renews it and
// keeps the renewed copy in Netlify Blobs, because functions can't change env vars.
import { createHash } from 'node:crypto'
import { getStore } from '@netlify/blobs'

const KEY = 'access-token'
const openStore = () => getStore({ name: 'instagram', consistency: 'strong' })

// Ties the renewed copy to the env token it came from, so pasting a new token in Netlify wins.
const fingerprint = (token) => createHash('sha256').update(token).digest('hex')

export async function getToken(open = openStore) {
  const envToken = process.env.INSTAGRAM_ACCESS_TOKEN?.trim()
  if (!envToken) return null
  try {
    const saved = await open().get(KEY, { type: 'json' })
    if (saved?.token && saved.source === fingerprint(envToken)) return saved.token
  } catch {
    // Blobs is not available in local development; the env token is enough there.
  }
  return envToken
}

export async function refreshToken(open = openStore) {
  const current = await getToken(open)
  if (!current) throw new Error('INSTAGRAM_ACCESS_TOKEN is not configured')

  const url = new URL('https://graph.instagram.com/refresh_access_token')
  url.searchParams.set('grant_type', 'ig_refresh_token')
  url.searchParams.set('access_token', current)

  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) })
  const data = await response.json()
  if (!response.ok || !data.access_token) {
    throw new Error(data?.error?.message || `Instagram returned ${response.status}`)
  }

  await open().setJSON(KEY, {
    token: data.access_token,
    source: fingerprint(process.env.INSTAGRAM_ACCESS_TOKEN.trim()),
    refreshedAt: new Date().toISOString(),
  })
  return data.expires_in
}
