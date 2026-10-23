import { MapPin, Navigation } from 'lucide-react'
import { SHOP } from '../data.js'

export default function Location() {
  return (
    <section id="location" className="section section--cream">
      <div className="container">
        <header className="section__head">
          <p className="eyebrow">
            <MapPin size={16} /> Find Us
          </p>
          <h2>Visit GuruKirpa Collection</h2>
        </header>
        <div className="loc">
          <div className="loc__info">
            <h3>{SHOP.name}</h3>
            <p>
              <MapPin size={18} /> {SHOP.location}
            </p>
            <p className="muted">Open the map for the exact address and live directions.</p>
            <a className="btn btn--primary" href={SHOP.maps} target="_blank" rel="noopener noreferrer">
              <Navigation size={18} /> Get Directions
            </a>
          </div>
          <div className="loc__map">
            <iframe
              title="GuruKirpa Collection on Google Maps"
              src={SHOP.mapEmbed}
              loading="lazy"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
