import { useEffect } from 'react'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import Categories from './components/Categories.jsx'
import About from './components/About.jsx'
import InstagramFeed from './components/InstagramFeed.jsx'
import WhyUs from './components/WhyUs.jsx'
import Location from './components/Location.jsx'
import Reviews from './components/Reviews.jsx'
import Contact from './components/Contact.jsx'
import Footer from './components/Footer.jsx'
import { SHOP } from './data.js'

// Structured data uses only verified details (name, phones, links, map coordinates).
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ClothingStore',
  name: SHOP.name,
  telephone: SHOP.phones.map((p) => p.tel),
  url: typeof window !== 'undefined' ? window.location.origin : undefined,
  hasMap: SHOP.maps,
  sameAs: [SHOP.instagram],
  geo: { '@type': 'GeoCoordinates', latitude: 29.1514911, longitude: 78.4084207 },
  areaServed: SHOP.location,
}

export default function App() {
  useEffect(() => {
    const s = document.createElement('script')
    s.type = 'application/ld+json'
    s.text = JSON.stringify(jsonLd)
    document.head.appendChild(s)
    return () => s.remove()
  }, [])

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Categories />
        <About />
        <InstagramFeed />
        <WhyUs />
        <Location />
        <Reviews />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
