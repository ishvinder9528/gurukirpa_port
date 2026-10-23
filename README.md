# GuruKirpa Collection: Website (React + Vite)

Single-page boutique site: React 18, Vite, Lucide icons, plain CSS (white / brown / beige theme),
plus a tiny Express server that keeps Instagram credentials **server-side**.

## Run locally

```bash
npm install
cp .env.example .env     # optional until you add Instagram credentials
npm run dev              # site on http://localhost:5173, API on http://localhost:3001
```

## Build and deploy

```bash
npm run build            # outputs dist/
npm start                # serves dist/ AND /api/instagram on PORT (default 3001)
```

- **Any Node host** (Render, Railway, VPS): run `npm run build` then `npm start`. Set the env vars from `.env.example`.
- **Vercel**: import the repo. `api/instagram.js` is the serverless function; Vite builds the frontend. Add env vars in project settings.

## Replace images (no code changes)

| File | Purpose |
|---|---|
| `public/images/logo.png` | Shop logo (a "GK" monogram shows until this exists) |
| `public/images/owner.png` | Owner portrait, transparent PNG/WebP, shown with `object-fit: contain` |
| `public/images/categories/<slug>.jpg` | Category photos. Slugs: `woollen-suits`, `stoles-shawls`, `woollen-leggings`, `blazers`, `cardigans`, `woollen-trousers`, `woollen-caps`, `suits`, `gowns`, `sharara-sets`, `dupattas`, `crop-tops`, `palazzo-pants`, `jeans` |

Missing category photos show an elegant placeholder.

## Instagram feed: setup

The browser only calls `/api/instagram`. The server picks the first source that works:

1. **Instagram Graph API (recommended, official, free)**
   - Convert `@gurukirpa.13` to a Business or Creator account.
   - In Meta for Developers create an app, add Instagram, and generate a **long-lived access token** for the account.
   - Put it in `.env` as `INSTAGRAM_ACCESS_TOKEN` (add `INSTAGRAM_USER_ID` if you use the Facebook-login flow).
   - Long-lived tokens last about 60 days; refresh before expiry (`GET graph.instagram.com/refresh_access_token`).
2. **Apify provider (no Meta approval needed, paid per use)**: set `APIFY_TOKEN` (uses `apify/instagram-post-scraper`).
3. **Fallback**: with neither configured, `server/snapshot.json` (posts fetched on 23 Oct 2026) is served and flagged stale.
   Post links always work, but Instagram's thumbnail links expire, so tiles fall back to a branded placeholder
   that still opens the post. If the API is down, the section shows a link to the Instagram profile.

Results are cached for `INSTAGRAM_CACHE_MINUTES` (default 30), so new posts appear automatically.

## Editing content

All shop details, categories and the testimonials list are in `src/data.js`.
Add real customer testimonials to `TESTIMONIALS` only when you have them. No fake reviews or prices are shown.
