import express from 'express'
import path from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import instagramHandler from '../netlify/functions/instagram.js'
import orderEmailsHandler from '../netlify/functions/order-emails.js'
import sitemapHandler from '../netlify/functions/sitemap.js'

// Minimal .env loader (no extra dependency)
const here = path.dirname(fileURLToPath(import.meta.url))
const envPath = path.join(here, '..', '.env')
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
  }
}

const app = express()
const port = process.env.PORT || 3001

app.get('/api/instagram', async (req, res) => {
  const response = await instagramHandler(req)
  const payload = await response.json()

  res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=600')
  res.status(response.status).json(payload)
})

app.post('/api/order-emails', async (_req, res) => {
  res.status((await orderEmailsHandler()).status).end()
})

app.get('/sitemap.xml', async (_req, res) => {
  res.type('application/xml').send(await (await sitemapHandler()).text())
})

if (process.env.NODE_ENV === 'production') {
  const dist = path.join(here, '..', 'dist')
  app.use(express.static(dist, { extensions: ['html'], redirect: false }))
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')))
}

app.listen(port, () => console.log(`GuruKirpa server running on http://localhost:${port}`))
