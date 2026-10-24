import instagramHandler from '../netlify/functions/instagram.js'

export default async function handler(req, res) {
  const response = await instagramHandler(req)
  const payload = await response.json()

  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600')
  res.status(response.status).json(payload)
}
