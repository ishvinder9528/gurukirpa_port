import { Fragment } from 'react'
import { Navigate, useLocation } from 'react-router'
import Celebration from '../components/Celebration.jsx'
import HowToOrder from '../components/HowToOrder.jsx'
import Hero from '../components/Hero.jsx'
import Rail from '../components/Rail.jsx'
import NewArrivals from '../components/NewArrivals.jsx'
import Wardrobes from '../components/Wardrobes.jsx'
import InstagramFeed from '../components/InstagramFeed.jsx'
import WhyUs from '../components/WhyUs.jsx'
import VisitShop from '../components/VisitShop.jsx'
import Reviews from '../components/Reviews.jsx'
import { useParty } from '../lib/party.js'
import { useSite } from '../lib/site.js'
import { usePageMeta } from '../lib/usePageMeta.js'

// These were sections of the old one-page site; shared links to them still work.
const MOVED = { '#about': '/about', '#contact': '/contact' }

// The owner chooses their order, and which ones show, in /admin/website.
const PARTS = {
  categories: <Rail />,
  arrivals: <NewArrivals />,
  collections: <Wardrobes />,
  instagram: <InstagramFeed />,
  why: <WhyUs />,
  visit: <VisitShop portrait />,
  reviews: <Reviews />,
}

export default function Home() {
  const { site } = useSite()
  const party = useParty()
  const { hash } = useLocation()
  usePageMeta(
    'Ladies Suits & Winter Wear',
    'GuruKirpa Collection, Noorpur: beautiful ladies’ suits, elegant ethnic wear, gowns, sharara sets and cozy winter fashion.',
  )
  if (MOVED[hash]) return <Navigate to={MOVED[hash]} replace />

  return (
    <>
      {party && <Celebration />}
      <Hero />
      {party && <HowToOrder />}
      {site.sections.filter((s) => s.show).map(({ id }) => (
        <Fragment key={id}>{PARTS[id]}</Fragment>
      ))}
    </>
  )
}
