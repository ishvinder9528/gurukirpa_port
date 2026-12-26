import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import SitePhoto from './SitePhoto.jsx'
import { useCategories, useSite } from '../lib/site.js'

export default function Hero() {
  const { site, ready } = useSite()
  const { categories, groups } = useCategories()
  const [index, setIndex] = useState(0)
  const slides = site.slides
  const at = Math.min(index, slides.length - 1)
  const slide = slides[at]
  const next = slides[(at + 1) % slides.length]
  // A banner may still point to a category that was hidden or removed.
  const open = [...categories.map((c) => `/shop/${c.slug}`), ...groups.map((g) => `/shop?group=${g.id}`)]
  const link = /^\/shop[/?]/.test(slide.link) && !open.includes(slide.link) ? '/shop' : slide.link
  const startX = useRef(null)
  const swipe = (e) => {
    const by = e.changedTouches[0].clientX - startX.current
    if (slides.length > 1 && Math.abs(by) > 48) move(by < 0 ? 1 : -1)
  }
  const move = (by) => setIndex((at + by + slides.length) % slides.length)

  // The admin preview jumps to the banner being edited.
  useEffect(() => {
    const show = (e) => e.detail.slide != null && setIndex(e.detail.slide)
    window.addEventListener('preview-show', show)
    return () => window.removeEventListener('preview-show', show)
  }, [])

  return (
    <section className="hero" aria-label="Highlights">
      <div className="container hero__inner">
        <div className="hero__photos" onTouchStart={(e) => (startX.current = e.touches[0].clientX)} onTouchEnd={swipe}>
          <div className="jharokha hero__main">
            <span className="arch">{ready && <SitePhoto key={slide.image} path={slide.image} eager fetchpriority="high" />}</span>
          </div>
          {slides.length > 1 && (
            <button className="jharokha hero__next" onClick={() => move(1)} aria-label={`Next: ${next.title}`}>
              <span className="arch">{ready && <SitePhoto key={next.image} path={next.image} eager />}</span>
            </button>
          )}
        </div>
        <div className="hero__copy">
          <div aria-live="polite" className={ready ? undefined : 'is-waiting'}>
            <h1>{slide.title}</h1>
            {slide.text && <p className="lead">{slide.text}</p>}
          </div>
          <div className="hero__actions">
            <Link className="btn btn--rani" to={link} viewTransition>
              Shop now
            </Link>
            {slides.length > 1 && (
              <div className="hero__arrows">
                <button className="icon-btn" aria-label="Previous highlight" onClick={() => move(-1)}>
                  <ArrowLeft size={20} />
                </button>
                <span className="hero__count">
                  {at + 1} / {slides.length}
                </span>
                <button className="icon-btn" aria-label="Next highlight" onClick={() => move(1)}>
                  <ArrowRight size={20} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
