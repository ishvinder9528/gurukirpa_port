# Progress

**Now:** phases 1 to 5 are done and phase 6 is built except the final launch steps. **The store is live** from `main` (security changes pushed too, commit `60cd5ef`). A New Year and shop opening theme is committed on `ecommerce`, not pushed or merged into `main` yet.
**Next:** the owner tries the theme on a phone, then it goes to `main`, before 1 January. The owner does the items below.
**Waiting on the owner:** run `0006_security.sql` (the current version, even if an earlier one was run); run `0005_fewer_emails.sql` (without it, the delivered email is not sent); restart the local site and place a test order (Google login, emails, admin steps); say if the alert test email arrived; confirm the ₹1 delivery charge for Uttar Pradesh is only for testing; copy the four new settings from `.env` to Netlify; replace the old Google client secret in `.env` too; say whether the first ₹1 order was deleted on purpose; real products, then `remove-test-products.sql`.

| Phase | Status |
|---|---|
| 0. Gather information and plan | Done, approved |
| 1. Foundation | Done |
| 2. Database | Done, live on Supabase |
| 3. Shop | Done, no real products yet |
| 4. Ordering | Done; opens when a UPI ID and delivery charges are set |
| 5. Admin | Done; the owner has signed in and added a product |
| 6. Polish and launch | Built and tested locally; live since 26 Dec 2026 |

## Decisions made

- 26 Dec 2026: everything must be free; the owner has only the domain.
- 26 Dec 2026: payment first only, no COD. All-India delivery, charges by location. Google ads removed. Current photos are demo.
- 26 Dec 2026: keep the site private until ordering works.
- 26 Dec 2026: the owner didn't like the first two looks. A silk, clothes rail and price tag design was also rejected and reverted. Current look: New Year and shop opening theme (midnight blue and gold).
- 26 Dec 2026: anyone can browse; ordering needs a Google login.
- 26 Dec 2026: emails only for a new order (owner and customer) and for delivered (customer).
- 26 Dec 2026: no authenticator app or two-step code for the admin login.
- 26 Dec 2026: Meta's own Instagram token is parked. Use Behold instead (chosen after the owner asked for another free way).

## Log (newest first)

### 26 Dec 2026: New Year and shop opening theme
- The owner rejected the silk and phulkari design (never committed) and asked for a New Year and website launch theme
- Home opens with a night sky: fireworks, a large 2027 filled with the shop's photos, a countdown to midnight (India time) and a ribbon the visitor can cut. Then the banners, then "Our shop is now online" with three ordering steps. Fairy lights at the top of every page
- Header, phone bar and footer are midnight blue with gold; categories are round; collections have a gold frame
- The countdown goes away at midnight; the festive parts go away on 1 Feb 2027, or when the owner switches them off in Admin > Website. No SQL needed
- No offer or discount is claimed anywhere
- Fixed: a page opened by its address could start scrolled down to where the last page was
- 68 tests and the build pass; all browser test sets pass, plus midnight, 1 February and the switch with a changed clock. Not tested on a real phone

### 26 Dec 2026: full scan and stronger security
- Checked from outside: visitors can't read orders, admins or the photo list; no secret files exposed. No working secrets in git history (one old Instagram token is there, already dead)
- Two-step admin login with an authenticator app was built, then removed the same day: the owner doesn't want it. Don't add it again
- Orders: need a Google login (an email-only account could order before); at most 6 waiting and 15 a day per person, so made-up payment references can't hold all the stock; the attempt limits can't be dodged with a forged address header
- Server: `/api/order-emails` allows 10 calls a minute per visitor; unknown addresses now answer 404 instead of 200; two more security headers
- Vite updated from 5 to 7 (one critical and one moderate problem, in the tool used on the owner's computer); npm audit is clean
- Fonts are served from this site instead of Google; the logo went from 88 KB to 6 KB
- Fixed: the backup left out the website text; the phone bar covered the payment QR code, and payment now comes first on the order page
- 67 tests and the build pass; 6 browser test sets pass. Not tested: 0006 on the real Supabase, the Netlify rules and call limit

### 26 Dec 2026: the store went live
- The owner merged `ecommerce` into `main` and pushed. gurukirpa.store shows the store, and `/api/instagram` there uses Behold
- Checked live, read only: main pages open, category link previews and the sitemap work. No products, so nobody can order yet
- Not checked live: Google login, a real order, order emails, the hourly job

### 26 Dec 2026: better phone layout
- The owner asked for a better UI. Colours, fonts and arches are unchanged
- Phones: bar at the bottom (Home, Shop, WhatsApp, Wishlist, Account); price and Add to cart stay on screen on product pages; swipe the banners; filters behind one button, so products show on the first screen
- Everywhere: collections are photo cards with the name on the photo, "Why shop with us" is a dark panel, product pages say how delivery, pickup and payment work (from the settings), shorter footer
- 63 tests and the build pass. Browser: new phone checks, categories, website editor, admin, login and ordering; axe clean, no sideways scrolling at 6 widths. Not tested on a real phone
- Seen on the live data: the shop has no products again

### 26 Dec 2026: only three order emails, with a proper design
- The owner asked for fewer emails. Customer: ordered, and delivered (or collected). Owner: new order. The payment, sent, ready, cancelled and refunded emails are gone, so the owner checks `/admin` for payment references
- New branded HTML design with product photos, totals, address and one button. The delivered email asks for a Google review
- `0005_fewer_emails.sql` is new and not run live yet. The old kinds are never sent, even before it is run
- 63 tests and the build pass; emails checked in Chrome at 390 and 700 px. Not tested: how Gmail or Outlook show them
- Sent the three as [DEMO] emails to the owner's alert address through Resend; the owner still has to say how they look

### 26 Dec 2026: test with live data and the real settings
- 6 test products are live again and open correctly; add to cart and the sign-in step work. The live order list is still empty
- Home shows the 5 latest Instagram posts with pictures, on phone and computer widths
- Resend accepted a test email to the owner's alert address; the owner still has to confirm it arrived
- Google sign-in page opens. `.env` still holds the old client secret and Google still accepts it, so it has not been deleted
- Live delivery charges are now: Uttar Pradesh ₹1, rest of India ₹150
- The owner's local server was started before the emails were built; it needs a restart
- 60 tests and the build pass. No code changed. Not tested: finishing a Google login, a full order with emails

### 26 Dec 2026: checked the email and Instagram settings with the real services
- `.env` holds all the settings, git ignores it, and none of the secret values are in the code or the build
- Behold: 6 real posts; `/api/instagram` code returns the latest 5 and their pictures load
- Resend: accepted a test email from `orders@gurukirpa.store` to its own test inbox. Not checked: delivery to a real inbox
- Supabase: `0004` is live, the secret key works, and the public key is refused by both email functions
- Live data: 12 categories, 0 products, 0 orders. The test products are gone, and so is the ₹1 order; the remove file does not delete orders, so the reason is unknown
- 60 tests pass. No code changed. Not tested: a full order with emails

### 26 Dec 2026: order emails and Instagram without a Meta token
- The owner asked for another way to show Instagram posts, so it is no longer parked. `/api/instagram` can now read a free Behold feed (`BEHOLD_FEED_URL`); without it, nothing changes
- Emails through Resend. Customer: order placed, paid, sent or ready, cancelled, refunded. Owner: new order, payment to check
- The database keeps the list of emails due (`0004_order_emails.sql`), so an order never fails because of an email. Failed ones are retried hourly for 20 hours, and none is sent twice
- Telegram alerts were ruled out: India blocked Telegram for some days in June 2026
- Tested with stand-ins for Resend and Behold. Not tested: a real email, a real feed, 0004 on Supabase
- Privacy text now mentions Resend and Behold

### 26 Dec 2026: manage categories and home sections
- `/admin/website` has two new tabs. Categories: add, edit, remove, reorder, show or hide, photo. Home sections: reorder, show or hide everything under the banners
- The shop now reads categories from the database, so changes appear everywhere (Home, Shop, footer, product form, sitemap, shared links). No new SQL
- Hiding a category hides its products too. A category with products can't be removed. Renaming keeps the page address. The three collections are fixed in the code
- 53 tests pass; the new screens tested in Chrome on a local copy of the database, including failed saves; axe scan clean, 5 widths
- Live read-only check: queries work. The live settings already had "Shop by category" switched off (not by the tests); left as it is
- Not tested: the edge function and sitemap on Netlify itself

### 26 Dec 2026: first real order
- The owner placed the ₹1 test order. Live stock of the test shawl went from 10 to 9, and the database refuses orders without a login, so real sign-in and ordering work
- Not confirmed yet: that the ₹1 arrived, and the admin steps for this order (orders can't be read without the admin login)

### 26 Dec 2026: test products
- `supabase/testing/add-test-products.sql` adds 6 products named "TEST ...", including a ₹1 one for a real UPI test; `remove-test-products.sql` removes only those. Both tried on the local copy; the owner runs them in Supabase

### 26 Dec 2026: Google login switched on
- The owner ran 0003 and switched on Google in Supabase. Checked live: orders without a login are refused, and the site's button reaches Google's sign-in page with no error. A complete real sign-in is not tested yet
- Google client ID and secret are in `.env` as the owner's private copy; the site doesn't read them
- No visible products. The photo of the old "Stole" is gone, so it was deleted or its photo replaced; new products were either not saved or are hidden

### 26 Dec 2026: customer login with Google
- Checkout asks for Google sign-in and comes back with the cart and typed details kept. New pages `/login` and `/account` (past orders). Tracking by number and phone still works without login
- The database refuses orders without a login (`0003_customer_login.sql`, not run by the owner yet) and allows 3 unpaid orders per login
- Google blocks sign-in inside the Instagram and Facebook apps, so those visitors are told to open the page in their browser
- Privacy and terms text updated. 51 tests pass; the whole journey tested in Chrome with a stand-in for Google. Real Google sign-in not tested: it is still switched off in Supabase
- Live recheck: returns policy good, announcement now "UPTO 10% OFF", delivery charges unchanged, no visible products

### 26 Dec 2026: second pre-launch check
- Delivery charges live and correct: Uttar Pradesh ₹100, rest of India ₹150, free from ₹5,999. The zone is named "Noorpur" but covers all of Uttar Pradesh; asked the owner if that is meant
- Returns policy saved: "No Return and Exchange". Told the owner that online sellers in India must still accept damaged, wrong or not-as-described items, and suggested wording
- Still open: test product, 50% line, real UPI payment

### 26 Dec 2026: pre-launch check
- The owner ran 0002 SQL and saved the UPI ID, free delivery above ₹5,999, address, hours and an announcement. Real photo upload and storage work
- Live database checked read-only: visitors can't read orders, order items or admins
- 12 pages opened with the live data, no errors. 49 tests pass, no known package problems, no secret keys in the files
- Blocking launch: no delivery charges, no returns policy, test product still showing

### 26 Dec 2026: second redesign, website editor, preview, phase 6
- New look for the shop and admin (details in `PROJECT_INFO.md`). The moving hero background was removed
- `/admin/website`: banners, collection photos, category photos, owner photo, announcement, address, hours, policies. Needs `0002_site_content.sql`; until it is run the site uses its built-in text and photos, and the admin page shows the SQL to copy
- Live preview beside the website and product forms, phone or computer size, including photos that aren't saved yet
- Policy pages. Privacy and terms describe only what the site does; the owner should read them. Returns is empty until the owner writes it, and the footer hides it until then
- Titles and photos for shared links: fixed pages are prepared at build time, product pages by a Netlify edge function. The sitemap now includes products
- Security header (Content-Security-Policy) added; `npm audit` finds no known problems
- Not tested: the edge function, sitemap and headers on Netlify itself (tested locally only)

### 26 Dec 2026: phase 5, admin
- `/admin`: login, orders, products with photo upload, settings, delivery charges, backup and an orders file for Excel
- New orders and payment references are checked every 30 seconds with a small request; a sound plays if the bell is switched on
- Warns when one UPI reference is used on two orders, and before leaving a product with unsaved changes
- A stock number can't overwrite a change made by an order while the form was open
- Photos are shrunk in the browser to two sizes (WebP, or JPEG on Safari). An 11 MB photo became about 600 KB
- Added `@supabase/supabase-js`; only the admin pages download it. No new SQL was needed
- Tested in Chrome against a local copy of the database with the real access rules: wrong password, a login that isn't an admin, a failed upload and retry, a whole order, cancel and refund, backup, delete. Axe scan clean, 5 widths. 41 tests pass
- Not tested: the real Supabase login and photo storage (the owner's login is needed), and a real iPhone or Android phone

### 26 Dec 2026: phase 4, ordering
- Cart panel, checkout (delivery or shop pickup), UPI payment page with QR code, order status page, order tracking
- Delivery charge appears as soon as the PIN code and state are filled in
- A lost connection can't create a second order: retrying sends the same request id
- Without a UPI ID, checkout offers "Order on WhatsApp" with the cart filled in
- Tested whole orders in Chrome against a local copy of the database running the real SQL, including price changes, sold-out items, wrong phone numbers and tracking from another device. No test data went to Supabase
- 34 tests pass; axe scan clean on cart, checkout, payment, order and tracking
- Not tested: a real UPI payment. "Open my UPI app" and the QR code must be tried on real phones once the UPI ID is set

### 26 Dec 2026: phase 3, shop
- The owner ran the SQL. Checked live: 12 categories, visitors blocked from orders and admin actions, ordering locked until a UPI ID is set. A second run gave "relation admins already exists", which is harmless
- Product pages, search, size, colour, price and sort filters, wishlist, new arrivals on Home, search and wishlist icons in the header
- With no products, the shop shows categories as before and Home hides "New arrivals"
- Tested with sample products inside the browser test only; none were added to the database
- 28 tests pass; axe scan clean on 5 pages; layouts checked at 5 widths

### 26 Dec 2026: full redesign
- New look for every page: rani pink, marigold and ink, new fonts, clothes rail on Home (details in `PROJECT_INFO.md`)
- Shop page can be filtered by Winter, Ethnic or Western
- Owner photo moved from the top of Home to "See it in person" and About; now 53 KB WebP instead of 540 KB
- Demo photos: grey strip cropped off gowns, two woollen photos made smaller
- Checked in Chrome at 320, 390, 768, 1024 and 1440px, plus an axe accessibility scan of 6 pages
- The Supabase SQL had still not been run when checked

### 26 Dec 2026: phase 2, database
- Checked the Supabase project: online, with none of the shop tables
- Wrote the whole database in `supabase/migrations/0001_shop.sql`: tables, access rules, order functions, photo storage, the 12 categories
- Added an hourly job that frees stock from unpaid orders and keeps Supabase awake (not run on Netlify yet)
- 16 database tests in a local Postgres; 21 tests pass in total
- Defaults chosen, changeable in `settings`: unpaid orders held 24 hours, shop pickup on, no free-delivery amount
- Orders are refused until a UPI ID and at least one matching delivery charge exist

### 26 Dec 2026: Instagram token check
- The owner supplied a token from the Meta app "Gurukirpa". It was a Facebook user token (starts `EAG`) with no Instagram permission, valid for a few hours only, so it can't run the feed
- Still needed: a token from "API setup with Instagram business login" (starts `IG`)
- The token was not kept in the project

### 26 Dec 2026: phase 1, foundation
- Split the one-page site into Home, Shop, 12 category pages, About, Contact and a not-found page
- Page transitions, active menu item, skip link, titles and descriptions for each page
- Removed the AdSense script; fixed the social preview image address; sitemap now lists 16 pages
- Instagram: saved post links when the feed fails, weekly token renewal, 5 tests
- Gowns photo reduced from 4.8 MB to 270 KB
- Added `netlify.toml`; rewrote README and `.env.example`
- Removed unused files: `server/instagram.js`, `server/snapshot.json` (posts moved to `netlify/lib/`)
- Checked every page in Chrome at phone and desktop sizes: no errors, no sideways scrolling

### 26 Dec 2026: information and plan
- Read all code, checked the live site and the free-plan limits
- Created `CLAUDE.md`, `docs/PROJECT_INFO.md`, `docs/PLAN.md` and this file
- Found the live Instagram feed is broken (invalid token)
- No app code changed. Nothing committed

### 26 Dec 2026: tools
- Added `@paper-design/shaders-react` to the project (not used yet, not committed); the build passed
- Installed Claude Code plugins (agent-skills, humanizer, hyperframes) and `playwright-cli` on this computer
