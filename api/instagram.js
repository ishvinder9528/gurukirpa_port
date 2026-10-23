// Vercel serverless entry (same loader as the Express server).
import { getInstagramFeed } from '../server/instagram.js'

export default async function handler(_req, res) {
  const feed = await getInstagramFeed()
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600')
  res.status(200).json(feed)
}
