# GuruKirpa Collection

Website for the GuruKirpa Collection shop, https://gurukirpa.store. React 18, Vite, React Router, plain CSS, hosted on Netlify.
It is being turned into an online store: see `docs/PLAN.md` and `docs/PROGRESS.md`.

## Run locally

```bash
npm install
npm run dev      # site on http://localhost:5173, API on http://localhost:3001
npm test         # Instagram feed tests
npm run build    # outputs dist/
npm start        # serves dist/ and /api/instagram
```

Netlify builds with the settings in `netlify.toml`.

## Order emails

The customer gets an email when they place an order and when it is delivered (or collected from the shop).
The owner gets one for each new order. Other steps send no email. The texts and design are in `netlify/lib/orderEmails.js`.

1. Run `supabase/migrations/0004_order_emails.sql`, then `0005_fewer_emails.sql`, in the Supabase SQL Editor.
2. Make a free account at resend.com. Domains > Add domain > `gurukirpa.store`, then add the DNS records it shows in Netlify (Domains > gurukirpa.store > DNS records) and press Verify.
3. Resend > API keys > Create API key, with "Sending access" only.
4. Supabase > Project Settings > API keys: copy the secret key (starts `sb_secret_`). It can read every order, so it goes in Netlify only.
5. In Netlify > Environment variables set `RESEND_API_KEY`, `SUPABASE_SECRET_KEY` and `ORDER_ALERT_EMAIL` (where the owner's alerts go), then deploy.

Free limits: 100 emails a day, 3,000 a month. Emails that fail are tried again every hour for 20 hours.

## Security

Run `supabase/migrations/0006_security.sql` in the Supabase SQL Editor. The admin login is email and password only, so use a long password that you use nowhere else.

## Instagram feed

Easiest way, no Meta app or token:

1. In the Instagram app, make sure the account is a Business or Creator account (free).
2. Make a free account at behold.so. Sources > Add source > Basic source > Connect, and allow everything it asks for.
3. Add feed > JSON > Create feed, and copy the address (`https://feeds.behold.so/...`).
4. In Netlify set `BEHOLD_FEED_URL` to it and deploy.

New posts appear within about a day. The rest of this section is the direct way, used only when `BEHOLD_FEED_URL` is empty.

`/api/instagram` returns the 5 latest posts. If Instagram can't be reached, visitors see saved post links from
`netlify/lib/instagram-snapshot.js`, and the reason is in the Netlify function log.

To connect it, or reconnect after a password change:

1. The Instagram account must be a Business or Creator account.
2. Open the app at https://developers.facebook.com/apps, then **Instagram > API setup with Instagram business login**.
3. Click **Generate token** next to the account, log in and copy the token.
4. In Netlify, set `INSTAGRAM_ACCESS_TOKEN` to the new token and redeploy.

`netlify/functions/instagram-refresh.js` renews the token every week, so it doesn't run out after 60 days.
Changing the Instagram password still cancels it.

## Edit content

- Shop details, menu and categories: `src/data.js`
- Images: `public/images/logo.png`, `public/images/owner.webp`, `public/images/categories/<slug>.jpg`. Keep photos under about 300 KB.
- Add only real testimonials to `TESTIMONIALS`.

## Google login for customers

1. Run `supabase/migrations/0003_customer_login.sql` in the Supabase SQL Editor.
2. At console.cloud.google.com create a project, then open Google Auth Platform and fill in the app name and emails. Audience: External.
3. Clients > Create client > Web application. Authorised JavaScript origins: `https://gurukirpa.store` and `http://localhost:5173`. Authorised redirect URI: `https://ivfuayjgxgncripbesic.supabase.co/auth/v1/callback`.
4. Audience > Publish app, so everyone can sign in and not only test users.
5. Supabase > Authentication > Sign In / Providers > Google: switch on and paste the client ID and secret. The secret goes nowhere else.
6. Supabase > Authentication > URL Configuration: Site URL `https://gurukirpa.store`; redirect URLs `https://gurukirpa.store/**` and `http://localhost:5173/**`.
