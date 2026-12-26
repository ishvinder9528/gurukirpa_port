import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Scissors } from 'lucide-react'
import Countdown from './Countdown.jsx'
import { photoUrl } from '../lib/api.js'
import { startFireworks } from '../lib/fireworks.js'
import { YEAR } from '../lib/party.js'
import { useSite } from '../lib/site.js'

// New Year's Eve sky with the shop's opening ribbon across it. The year is cut out of the shop's own photos.
export default function Celebration() {
  const { site, ready } = useSite()
  const [open, setOpen] = useState(false)
  const canvas = useRef(null)
  const show = useRef(null)
  const thanks = useRef(null)
  const photos = [...new Set([...site.slides.map((s) => s.image), ...Object.values(site.collections)])].filter(Boolean)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    show.current = startFireworks(canvas.current)
    return () => show.current.stop()
  }, [])

  useEffect(() => {
    if (!open) return
    thanks.current.focus({ preventScroll: true })
    const timers = Array.from({ length: 9 }, (_, i) => setTimeout(() => show.current?.burst(0.1 + ((i * 0.37) % 0.8), 0.12 + (i % 3) * 0.15, 1.35), i * 170))
    return () => timers.forEach(clearTimeout)
  }, [open])

  return (
    <section className="party" id="new-year" aria-labelledby="party-title">
      <canvas ref={canvas} className="party__sky" aria-hidden="true" />
      <div className="container party__inner">
        <h2 id="party-title">
          Happy New Year <span className="visually-hidden">{YEAR}</span>
          <span className="year" aria-hidden="true">
            {[...YEAR].map((digit, i) => (
              <span key={i} style={ready && photos.length ? { backgroundImage: `url("${photoUrl(photos[i % photos.length], true)}")` } : undefined}>{digit}</span>
            ))}
          </span>
        </h2>
        <p className="party__line">New year, new wardrobe, and our new online shop.</p>
        <Link className="btn btn--gold" to="/shop" viewTransition>
          Start shopping <ArrowRight size={20} aria-hidden="true" />
        </Link>
        <Countdown />
      </div>
      <div className={`ribbon ${open ? 'is-cut' : ''}`}>
        <span className="ribbon__half" aria-hidden="true" />
        <span className="ribbon__half" aria-hidden="true" />
        {open ? (
          <p ref={thanks} tabIndex={-1}>We’re open! Thank you for cutting the ribbon.</p>
        ) : (
          <button type="button" className="btn btn--gold" onClick={() => setOpen(true)}>
            <Scissors size={20} aria-hidden="true" /> Cut the ribbon
          </button>
        )}
      </div>
    </section>
  )
}
