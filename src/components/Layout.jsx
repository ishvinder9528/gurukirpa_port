import { useEffect, useRef } from 'react'
import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router'
import Navbar from './Navbar.jsx'
import CartPanel from './CartPanel.jsx'
import Footer from './Footer.jsx'
import TabBar from './TabBar.jsx'
import { SHOP } from '../data.js'
import { useParty } from '../lib/party.js'
import { useSite } from '../lib/site.js'

// Structured data uses only verified details (name, phones, links, map coordinates).
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ClothingStore',
  name: SHOP.name,
  telephone: SHOP.phones.map((p) => p.tel),
  url: SHOP.url,
  hasMap: SHOP.maps,
  sameAs: [SHOP.instagram],
  geo: { '@type': 'GeoCoordinates', latitude: 29.1514911, longitude: 78.4084207 },
  areaServed: SHOP.location,
}

export default function Layout() {
  const { pathname } = useLocation()
  const { site } = useSite()
  const party = useParty()
  const tabs = !/^\/(product|checkout|order)/.test(pathname) // those pages have their own main button
  const loading = useNavigation().state === 'loading'
  const main = useRef(null)
  const lastPath = useRef(pathname)

  useEffect(() => {
    const s = document.createElement('script')
    s.type = 'application/ld+json'
    s.text = JSON.stringify(jsonLd)
    document.head.appendChild(s)
    return () => s.remove()
  }, [])

  // Moves keyboard and screen-reader users to the new page's content.
  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {loading && <div className="page-progress" aria-hidden="true" />}
      {site.announcement && <aside className="announcement" aria-label="Announcement">{site.announcement}</aside>}
      <Navbar />
      <main id="main" ref={main} tabIndex={-1}>
        {party && <span className="lights" aria-hidden="true" />}
        <Outlet />
      </main>
      <Footer />
      {tabs && <TabBar />}
      <CartPanel />
      {/* Every full page load has the key 'default', so another page's scroll position would be used. */}
      <ScrollRestoration getKey={(l) => (l.key === 'default' ? l.pathname : l.key)} />
    </>
  )
}
