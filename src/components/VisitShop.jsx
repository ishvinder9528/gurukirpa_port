import { Navigation, Phone } from 'lucide-react'
import OwnerPhoto from './OwnerPhoto.jsx'
import { SHOP } from '../data.js'
import { useSite } from '../lib/site.js'

export default function VisitShop({ portrait = false }) {
  const { site } = useSite()
  return (
    <section id="location" className="section">
      <div className={`container visit ${portrait ? 'visit--portrait' : ''}`}>
        {portrait && <OwnerPhoto />}
        <div className="visit__text">
          <h2>See it in person</h2>
          <p>
            The shop is in {SHOP.location}. Come in, take your time, and let us help you pick the perfect look.
          </p>
          {(site.address || site.hours) && (
            <dl className="facts">
              {site.address && <div><dt>Address</dt><dd>{site.address}</dd></div>}
              {site.hours && <div><dt>Open</dt><dd>{site.hours}</dd></div>}
            </dl>
          )}
          <div className="actions">
            <a className="btn btn--rani" href={SHOP.maps} target="_blank" rel="noopener noreferrer">
              <Navigation size={18} aria-hidden="true" /> Get directions
            </a>
            <a className="btn btn--line" href={`tel:${SHOP.phones[0].tel}`}>
              <Phone size={18} aria-hidden="true" /> Call the shop
            </a>
          </div>
        </div>
        <iframe
          className="visit__map"
          title="GuruKirpa Collection on Google Maps"
          src={SHOP.mapEmbed}
          loading="lazy"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </section>
  )
}
