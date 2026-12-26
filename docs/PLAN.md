# Ecommerce plan

Status: approved with changes on 26 Dec 2026: prepaid only, all-India delivery with charges by location, Google ads removed

## Goal

Turn gurukirpa.store into a shop where customers browse, order and track, and the owner manages products and orders from a phone. No monthly cost beyond the domain.

## Free stack

| Need | Choice | Free limit to watch |
|---|---|---|
| Website | Keep React + Vite, on Netlify | 300 credits a month: 15 per production deploy, 20 per GB of traffic. The site pauses if they run out |
| Database, photos, admin login | Supabase Free | 500 MB database, 1 GB photos, 5 GB traffic a month. Pauses after about 7 days without use |
| Payments | Prepaid only: UPI to the shop's own UPI ID | No gateway fee. The owner checks each UPI payment by hand |
| Messages | WhatsApp links with the order filled in | The customer taps Send |
| Images | Shrunk to WebP in the browser before upload | Keeps us inside the limits |

Why these: the site already runs on Netlify, so the domain needs no changes. Supabase covers the database, photos and login in one free account.

Safeguards: a small daily job stops Supabase from pausing. The free plan has no backups, so the admin gets a "Download backup" button. If traffic outgrows Netlify, Cloudflare serves static files free without a traffic cap and the same code can move there.

Limits were checked by web search in December 2026. Confirm them on the providers' pricing pages at signup.

## What customers get

- Home page with owner-editable banners in arches (done), with new arrivals and featured products
- Shop page: search, category, size, colour and price filters, sorting
- Product page: photo gallery with zoom, sizes, colours, stock, stitched/unstitched, related items, WhatsApp share
- Slide-out cart and wishlist, saved on the device
- One-page checkout without an account: name, phone, address and PIN code, delivery charge shown before paying by UPI, or pick up from the shop
- Order confirmation and tracking by order number + phone
- "Ask on WhatsApp" on every product. Products without a price show this instead of "Add to cart"
- About, contact, delivery, returns, privacy and terms pages
- Smooth motion: page transitions, loading placeholders, add-to-cart feedback

## What the owner gets (`/admin`)

- Secure login; works on a phone
- Add and edit products: photos, price, sale price, sizes, colours, stock, hide/show
- Orders: new, confirmed, packed, shipped, delivered, cancelled; mark UPI as received; WhatsApp the customer in one tap
- Website page: banners, photos, address, policies, with a live preview
- Alert sound for new orders while the page is open
- Today's orders, sales, low stock, delivery charges by location, backup download

## Pages

`/`, `/shop`, `/shop/:category`, `/product/:slug`, `/wishlist`, `/checkout`, `/order/:number`, `/track`, `/about`, `/contact`, `/policies/:page`, `/admin/*`

## Data

| Table | Holds |
|---|---|
| `categories` | The current 12, editable |
| `products` | Name, slug, category, description, fabric, stitched/unstitched, price, sale price, visible, featured |
| `product_images` | Photo paths and order |
| `product_variants` | Size, colour, stock |
| `orders`, `order_items` | Customer, address, payment, status, prices at the time of order |
| `delivery_zones` | Delivery charge by state or PIN code prefix, with a default for the rest of India |
| `settings` | Free-delivery amount, UPI ID |
| `admins` | Who can use `/admin` |

Security rules:

- The database calculates prices and totals and reduces stock in one step. Values sent by the browser are never trusted.
- Customers can read visible products only. Orders can be read by admins, or through tracking with the matching number and phone.
- Order creation and tracking are rate limited, and order numbers can't be guessed in sequence.

## Phases

Each phase ends with a working build, a test in a real browser on phone and desktop sizes, and updated docs.

| # | Phase | Result |
|---|---|---|
| 1 | Foundation | Routes, layout, compressed images, fixes for the known problems we can fix in code |
| 2 | Database | Supabase tables, security rules, order functions, tests |
| 3 | Shop | Home, shop, product, search, filters, wishlist |
| 4 | Ordering | Cart, checkout, delivery charges by PIN code, UPI, confirmation, tracking, WhatsApp |
| 5 | Admin | Products, photo upload, orders, settings, backup |
| 6 | Polish and launch | Motion, Google and WhatsApp previews, accessibility, speed, security check, go live |

Work happens on a separate branch. The live site doesn't change until the owner approves launch. Sample products are used for testing only and are clearly marked.

## Not included in version 1

- Cash on delivery: the owner wants payment first
- Card payments and automatic UPI confirmation: gateways charge per order
- SMS or phone OTP login: costs money per message
- Courier booking: the owner types in the tracking number
- Email and password accounts for customers: they sign in with Google to order (added 26 Dec 2026)
- Customer reviews on products: can be added once there are real orders
- AI chat or AI search: "smooth ai" was read as "smooth UI". Say so if AI was meant

## Risks

- UPI "tap to pay" links may not work in every UPI app with a personal UPI ID. A QR code and copyable UPI ID are shown too, and it will be tested on real phones.
- UPI fee rules are changing for some larger merchant payments. Check with the shop's bank or UPI app.
- Customers can claim a UPI payment they didn't make. The owner packs an order only after seeing the money in the bank or UPI app, not from a screenshot.
- Unpaid orders hold stock. They are cancelled automatically after a set time and the stock returns.

## Owner's decisions (26 Dec 2026)

| Question | Answer |
|---|---|
| Payments | Payment first only. No cash on delivery |
| Delivery | All India. Charges depend on the location |
| Google ads | Removed |
| Current category photos | Demo only; the owner will replace them |

## Needed from the owner

Before phase 2: a free Supabase account (steps will be given).

Before launch: products with real photos, prices, sizes and stock; UPI ID; delivery charges for each state or area; return policy; full shop address.
