import { refreshToken } from '../lib/instagram-token.js'

// Instagram tokens expire after 60 days unless renewed.
export default async function handler() {
  try {
    const expiresIn = await refreshToken()
    console.log(`[instagram] token renewed, valid for ${Math.round(expiresIn / 86400)} days`)
  } catch (error) {
    console.error('[instagram] token renewal failed:', error.message)
  }
}

export const config = { schedule: '@weekly' }
