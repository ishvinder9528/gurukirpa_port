import { MapPin, ArrowRight, Phone } from 'lucide-react'
import Logo from './Logo.jsx'

// Owner portrait: replace public/images/owner.png (transparent PNG/WebP). Shown with object-fit: contain.
export default function Hero() {
  return (
    <section id="home" className="hero">
      <div className="hero__bg" aria-hidden="true">
        <span className="hero__orb hero__orb--1" />
        <span className="hero__orb hero__orb--2" />
      </div>
      <div className="container hero__grid">
        <div className="hero__copy">
          <div className="hero__logo">
            <Logo size={56} />
          </div>
          <p className="eyebrow">
            <MapPin size={16} /> Your Fashion Destination in Noorpur
          </p>
          <h1>
            Discover Your Style with <em>GuruKirpa Collection</em>
          </h1>
          <p className="lead">Explore Beautiful Suits, Winter Wear &amp; Elegant Ethnic Fashion.</p>
          <div className="hero__cta">
            <a className="btn btn--primary" href="#collections">
              Explore Collections <ArrowRight size={18} />
            </a>
            <a className="btn btn--ghost" href="#contact">
              <Phone size={18} /> Contact Us
            </a>
          </div>
        </div>

        <div className="hero__portrait">
          <div className="hero__arch" aria-hidden="true" />
          <img
            src="/images/owner.png"
            alt="Owner of GuruKirpa Collection"
            width="632"
            height="787"
            fetchPriority="high"
          />
        </div>
      </div>
    </section>
  )
}
