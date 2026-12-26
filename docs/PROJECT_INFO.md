# Project information

Last checked against the code: 26 Dec 2026, `ecommerce` branch after category management was built

## The shop

| | |
|---|---|
| Name | GuruKirpa Collection |
| Tagline | Ladies Suits & Winter Wear |
| Location | Noorpur (map: 29.1514911, 78.4084207). Address entered by the owner in `/admin/website`: Opposite RamLeela Ground, Noorpur, 246734 |
| Phone / WhatsApp 1 | +91-7302033133 (main) |
| Phone / WhatsApp 2 | +91-9319141313 |
| Instagram | https://www.instagram.com/gurukirpa.13 |
| Google Maps | https://maps.app.goo.gl/VczbnvmLSqRMPkYNA |
| Google review link | https://g.page/r/CSu3-zlv0TeaEBM/review |
| Domain | https://gurukirpa.store (www redirects here) |
| Repo | https://github.com/ishvinder9528/gurukirpa_port |

Not in the project: prices, products, sizes, stock, delivery areas and charges, return policy, UPI ID, GST details, opening hours, real testimonials.

## Categories

The owner manages them in `/admin/website`; the database is the source. `src/data.js` holds the first 12 as a fallback for when the database can't be reached, and the three collections, which are fixed. The first 12 use `public/images/categories/<slug>.jpg` until `image_path` is set.

| Group | Categories (slug) |
|---|---|
| Winter Collection | Woollen Suits (`woollen-suits`, stitched & unstitched), Stoles & Shawls (`stoles-shawls`), Woollen Leggings (`woollen-leggings`), Blazers (`blazers`), Cardigans (`cardigans`), Woollen Trousers (`woollen-trousers`) |
| Ethnic Wear | Suits (`suits`, stitched & unstitched), Gowns (`gowns`), Sharara Sets (`sharara-sets`) |
| Western & Contemporary | Crop Tops (`crop-tops`), Palazzo Pants (`palazzo-pants`), Jeans (`jeans`) |

Recent Instagram posts also mention woollen Korean pants, woollen tops, Karachi-print woollen coat sets, Anarkalis and a readymade collection.

## Design (second redesign, 26 Dec 2026)

- Idea: light and quiet so the clothes carry the colour. Main photos sit in a cusped Mughal arch (`--arch` mask, `.arch`, gold frame `.jharokha`)
- Colours (CSS variables in `src/styles.css`): rani pink `--rani` `#b5124f` for actions only, pale blush `--mist` `#fbf3f5`, ink `--ink` `#2b1420`, soft text `--soft` `#6d5662`, gold line `--zari` `#c9a063` (never for text on white), footer `--wine` `#3b0f24`, WhatsApp green `--green` `#1f7a4d`
- Look: New Year's Eve (midnight blue, champagne gold, white; rani pink for actions). The festive parts (`Celebration.jsx`, `Countdown.jsx`, `HowToOrder.jsx`, the lights in `Layout.jsx`) end by themselves on 1 Feb 2027 (`src/lib/party.js`) and have a switch in Admin > Website > Banners and photos (`party` in the site content). The colours stay
- Fonts: Unbounded (only the 2027 digits, countdown and step numbers), Marcellus (headings), Anek Latin (everything else), served from this site (fontsource packages)
- 12px corners, pill buttons, no shadows, spacing in 4px steps, headings in sentence case
- Buttons: `.btn` plus `--rani` (main), `--line`, `--ink`, `--whatsapp`
- Mobile first; breakpoints at 640 and 900px. Reduced motion turns all animation off
- Admin: blush background, white cards, side menu on computers, bottom menu on phones; preview beside the form from 1100px

## Stack and hosting

- React 18, Vite 7, React Router 7, plain JavaScript and one CSS file. Products come from Supabase over plain `fetch`; so do the categories
- `lucide-react` icons. `@paper-design/shaders-react` is installed (the owner asked for it) but not used now
- Live on Netlify, DNS on Netlify's name servers. `netlify.toml` holds build, redirect and header settings
- `npm run dev` (site 5173, API 3001), `npm run build`, `npm test` (Node's built-in test runner; PGlite runs a local Postgres for the database tests)
- `main` is the live site. Ecommerce work is on the `ecommerce` branch

## Routes

| Route | Page file |
|---|---|
| `/` | `src/pages/Home.jsx`. Old `#about` and `#contact` links redirect to the new pages |
| `/shop` | `src/pages/Shop.jsx`, all categories. `?group=winter`, `ethnic` or `western` filters them |
| `/shop/:category` | `src/pages/Category.jsx`, its products, or a WhatsApp enquiry if there are none |
| `/product/:slug` | `src/pages/Product.jsx` |
| `/wishlist` | `src/pages/Wishlist.jsx`, saved in the browser, not indexed |
| `/checkout` | `src/pages/Checkout.jsx` |
| `/order/:number` | `src/pages/Order.jsx`: payment and status. Asks for the phone number on a new device |
| `/login` | `src/pages/Login.jsx`: Google sign-in, and where Google sends people back |
| `/account` | `src/pages/Account.jsx`: the customer's orders, sign out |
| `/track` | `src/pages/Track.jsx` |
| `/about`, `/contact` | `AboutPage.jsx`, `ContactPage.jsx` |
| `/admin` | `src/admin/OrdersPage.jsx`: figures and orders. `?show=` picks the list. All admin pages need a login and are not indexed |
| `/admin/orders/:number` | `OrderPage.jsx` |
| `/admin/products`, `/admin/products/:id` | `ProductsPage.jsx` (`?low=1` for low stock), `ProductPage.jsx` (`new` adds one) |
| `/admin/website` | `WebsitePage.jsx`: banners, photos, home sections, categories, address, policies |
| `/policies/:page` | `src/pages/Policy.jsx`: delivery, returns, privacy, terms |
| `/admin/settings` | `SettingsPage.jsx`: UPI ID, delivery charges, backup |
| anything else | `NotFound.jsx`, not indexed by Google |

## File map

| File | What it does |
|---|---|
| `index.html` | Default meta tags, fonts |
| `src/main.jsx` | Route list; pages except Home load on demand |
| `src/data.js` | Shop details, `waLink()`, menu, categories, why-us text, empty testimonials |
| `src/lib/usePageMeta.js` | Title, description, canonical and social tags for each page |
| `src/styles.css` | All styles |
| `src/components/Layout.jsx` | Navbar, footer, scroll position, focus, structured data |
| `src/components/ErrorPage.jsx` | Shown if a page fails to load |
| `src/components/Hero.jsx`, `Rail.jsx` | Home banners; round category photos |
| `src/components/Celebration.jsx`, `Countdown.jsx` | New Year opener: fireworks, 2027 filled with shop photos, countdown, ribbon to cut |
| `src/components/HowToOrder.jsx` | "Our shop is now online": three ordering steps, shown with the New Year theme |
| `src/lib/party.js`, `fireworks.js` | Theme dates and countdown; fireworks on a canvas |
| `src/components/SitePhoto.jsx`, `OwnerPhoto.jsx` | Any photo the owner can change |
| `src/lib/auth.js` | `useUser()`, Google sign-in, sign-out, `userRpc()` for calls that need a login |
| `src/lib/supabase.js` | Supabase client shared by login and admin; loaded only when needed |
| `src/components/SignIn.jsx` | Google button; message for in-app browsers |
| `src/lib/siteContent.js` | Editable content: defaults and checks (tested) |
| `src/lib/site.js`, `remoteStore.js` | `useSite()` and `useCategories()` load that content; kept in localStorage between visits |
| `src/lib/categoryList.js` | Category rows to page data, collections, fallback (tested) |
| `src/lib/preview.js` | Shop side of the admin preview (`?preview=1` inside our own frame only) |
| `src/lib/policies.js`, `pageText.js` | Policy text; page titles and descriptions |
| `src/components/CategoryLink.jsx`, `CategoryImage.jsx` | Category tile with the photo transition; photo with placeholder |
| `src/lib/api.js` | `rpc()` for database functions, `getSettings()`. Loads all visible products once (`useProducts`), refreshes after a minute; photo addresses |
| `src/lib/catalogue.js` | Prices, filters, sorting, related products (tested) |
| `src/lib/savedStore.js` | Shared code for lists kept in localStorage |
| `src/lib/wishlist.js` | Wishlist |
| `src/lib/cart.js` | Cart (ids and quantities only), cart panel open or closed, orders on this device |
| `src/lib/order.js` | Cart totals, form checks, error messages, UPI link, WhatsApp messages, order steps (tested) |
| `src/lib/useDeliveryCharge.js` | Asks the database for the delivery charge |
| `src/components/CartPanel.jsx`, `CartLine.jsx` | Slide-out cart |
| `src/components/CheckoutForm.jsx`, `Field.jsx`, `OrderTotals.jsx` | Checkout form, form field, totals |
| `src/components/UpiPayment.jsx`, `TrackForm.jsx` | QR code and UPI reference form; order lookup |
| `src/components/ProductBrowser.jsx` | Search and filters; kept in the page address |
| `src/components/ProductCard.jsx`, `ProductGrid.jsx`, `NewArrivals.jsx` | Product lists, loading and error states |
| `src/components/Gallery.jsx`, `VariantPicker.jsx`, `Price.jsx`, `ProductPhoto.jsx`, `WishlistButton.jsx` | Product page parts |
| `src/components/CategoryThumbs.jsx` | Row of small category links |
| `src/components/Wardrobes.jsx` | The three group panels on Home |
| `src/components/VisitShop.jsx` | Map and directions (Home, Contact); `portrait` adds the owner photo |
| `src/components/` (others) | Navbar, InstagramFeed, WhyUs, Reviews, Footer, Logo |
| `src/admin/client.js` | Supabase client for the admin only, loading helpers, plain-English errors, backup data |
| `src/admin/rules.js` | Order groups and next steps, WhatsApp texts, figures, product checks, Excel file (tested) |
| `src/admin/saveProduct.js`, `photos.js` | Saves a product (safe to repeat); shrinks and uploads photos |
| `src/admin/AdminLayout.jsx`, `Login.jsx`, `admin.css` | Login check, menu, new-order alert, admin styles |
| `src/admin/Editor.jsx` | Form with live preview; warning about unsaved changes |
| `src/admin/siteDraft.js`, `PhotoField.jsx` | Loads and saves website content; one replaceable photo |
| `src/admin/CategoriesTab.jsx`, `categoryDraft.js`, `MoveButtons.jsx` | Category editor; loads and saves categories; up and down buttons |
| `src/admin/VariantRows.jsx`, `PhotoPicker.jsx`, `Zones.jsx` | Parts of the product and settings pages |
| `netlify/functions/instagram.js` | `/api/instagram`: 5 latest posts from Behold, or Instagram directly, or saved links if that fails. Behold answers are kept 6 hours (free limit: 1,200 requests a month) |
| `netlify/functions/order-emails.js`, `netlify/lib/orderEmails.js` | `POST /api/order-emails`: sends the emails that are due; the three emails (new order to the owner; ordered and delivered to the customer) (tested in `tests/orderEmails.test.js`) |
| `src/components/QrCode.jsx` | QR code for UPI payment |
| `src/components/TabBar.jsx`, `BuyBar.jsx` | Phones only: shortcuts, and price with Add to cart, at the bottom of the screen |
| `src/components/BuyingFacts.jsx` | Delivery, pickup and payment lines on product pages, from the settings |
| `src/lib/orderEmails.js` | Calls it after an order or an admin step |
| `netlify/functions/instagram-refresh.js` | Weekly token renewal |
| `netlify/functions/housekeeping.js` | Hourly: cancels expired unpaid orders, retries emails, keeps Supabase awake |
| `netlify/functions/sitemap.js` | `/sitemap.xml` with categories and products |
| `netlify/edge-functions/shop-pages.js`, `netlify/lib/meta.js` | Product and category names and photos for shared links; 404 for missing or hidden ones |
| `scripts/pages.js` | After the build: a page file with its own title for each fixed page |
| `src/lib/supabaseConfig.js` | Supabase address and publishable key (both public by design) |
| `supabase/migrations/0001_shop.sql`, `0002_site_content.sql`, `0003_customer_login.sql`, `0004_order_emails.sql`, `0005_fewer_emails.sql`, `0006_security.sql` | The database; website content; customer login; list of emails due; which steps send an email; order limits |
| `supabase/testing/` | SQL to add and remove test products. Remove them before launch |
| `tests/site.test.js` | Website content, link previews, sitemap |
| `tests/database.test.js` | Order, stock and access tests |
| `netlify/lib/` | Token storage (Netlify Blobs) and saved posts |
| `server/index.js` | Local Express server using the same function |
| `api/instagram.js` | Vercel wrapper; not used by the Netlify site |
| `tests/catalogue.test.js` | Filter and price tests |
| `tests/admin.test.js` | Admin rules tests |
| `tests/order.test.js` | Cart, form and UPI link tests |
| `tests/instagram.test.js` | Feed and token tests |
| `public/` | Images, robots.txt. Add new fixed routes to `netlify/functions/sitemap.js` and `src/lib/pageText.js` |

Env vars (Netlify): `BEHOLD_FEED_URL`, `RESEND_API_KEY`, `SUPABASE_SECRET_KEY` (reads everything; never in the browser), `ORDER_ALERT_EMAIL`, `INSTAGRAM_ACCESS_TOKEN` (only used without Behold). Local: `PORT`.

## Database (Supabase project `ivfuayjgxgncripbesic`)

Money is in whole rupees. A product with no price shows "Ask on WhatsApp".

Tables: `admins`, `categories`, `products`, `product_images`, `product_variants` (size, colour, stock), `delivery_zones`, `settings` (one row), `orders`, `order_items`, `site_content` (one row of JSON; website photos are under `site/` in the bucket). Photo bucket: `products` (public, WebP or JPEG, 1 MB each). Upload each photo twice, as `name-lg.webp` and `name-sm.webp` (or `.jpg`), and store the `-lg` path.

| Function | Who | What it does |
|---|---|---|
| `get_delivery_charge(p_state, p_pincode, p_subtotal)` | everyone | Charge, or null if there is no delivery there. Longest PIN prefix wins, then state, then default |
| `my_orders()` | signed in | The caller's last 50 orders, with phone |
| `place_order(p_request_id, p_items, p_customer, p_fulfilment, p_expected_total)` | signed in (`LOGIN_REQUIRED` otherwise) | Prices, stock and order in one step. Reuse the same `p_request_id` when retrying |
| `track_order(p_number, p_phone)` | everyone | The order without its address, or null |
| `submit_payment(p_number, p_phone, p_upi_ref)` | everyone | Saves the 12-digit UPI reference |
| `housekeeping()` | everyone (harmless) | Cancels expired unpaid orders and returns their stock |
| `claim_order_emails()`, `finish_order_email(p_id)` | server only (secret key) | Hands over emails that are due; marks one as sent |
| `is_admin()` | signed in | Is this user an admin |
| `admin_set_order_status(p_order_id, p_status, p_courier, p_tracking_number)` | admin | Moves an order forward, or cancels it and returns stock |
| `admin_mark_refunded(p_order_id)` | admin | Records a refund |

- Order: `pending_payment` > `confirmed` > `packed` > `shipped` > `delivered`, or `cancelled` before shipping. Pickup skips `shipped`
- Payment: `unpaid` > `submitted` > `received`, or `refunded`
- `place_order` errors: `BAD_REQUEST`, `PAYMENTS_NOT_READY`, `BAD_NAME`, `BAD_PHONE`, `NOTE_TOO_LONG`, `BAD_ADDRESS`, `BAD_PINCODE`, `BAD_FULFILMENT`, `TOO_MANY_ORDERS`, `BAD_ITEMS`, `BAD_QUANTITY`, `ITEM_UNAVAILABLE`, `OUT_OF_STOCK`, `NO_DELIVERY`, `TOTAL_CHANGED`. `track_order` and `submit_payment` return `{ "error": ... }` instead
- Admins read orders directly but change them only through the functions
- After the first migration has run on Supabase, never edit it. Add `0002_...sql`

Make someone an admin: Authentication > Users > Add user, then in the SQL Editor:
`insert into public.admins select id from auth.users where email = 'their-email';`

## Known problems

- The admin and customer logins share one session per browser: signing out of one signs out of both.

- The returns policy isn't written. Only the owner can decide it; enter it in `/admin/website`.
- If the Supabase project changes, update the address in `netlify.toml` (security header) and `index.html` too.
- After sending a UPI reference the customer can't correct it on the site; they have to message the shop.

- Resend's free plan stops at 100 emails a day; one order uses 3.
- To add a home section in code: `SECTIONS` in `src/lib/siteContent.js` and `PARTS` in `src/pages/Home.jsx`.
- Two people editing the website at once: the last save wins.
- The admin loads the latest 500 orders. Older ones are in the backup file only, and the 30-day figure would be too low above 500 orders.
- Two phones editing the same product: the last save wins, except for stock.

1. **The live Instagram feed needs `BEHOLD_FEED_URL` in Netlify.** The address works locally. The fallback and weekly renewal work only after the `ecommerce` branch goes live; renewal is tested with a fake Instagram, not on Netlify.
2. The live site (`main`) still has the ads and the 4.8 MB gowns photo until this branch is deployed.
3. Category photos are demo pictures. Replace them before launch and never use them as product photos.
