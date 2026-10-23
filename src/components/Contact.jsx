import { Phone, MessageCircle, Instagram, Navigation } from 'lucide-react'
import { SHOP, waLink } from '../data.js'

export default function Contact() {
  return (
    <section id="contact" className="section contact">
      <div className="container">
        <header className="section__head section__head--light">
          <p className="eyebrow">Get in Touch</p>
          <h2>Contact GuruKirpa Collection</h2>
          <p>Call or message us for new arrivals, availability and orders.</p>
        </header>

        <div className="phones">
          {SHOP.phones.map((p) => (
            <a key={p.tel} className="phone" href={`tel:${p.tel}`}>
              <Phone size={22} />
              <span>{p.display}</span>
            </a>
          ))}
        </div>

        <div className="contact__actions">
          <a className="btn btn--light" href={`tel:${SHOP.phones[0].tel}`}>
            <Phone size={18} /> Call Now
          </a>
          <a
            className="btn btn--whatsapp"
            href={waLink('Hello GuruKirpa Collection, I would like to enquire.', SHOP.phones[0].wa)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={18} /> WhatsApp Us
          </a>
          <a className="btn btn--light" href={SHOP.instagram} target="_blank" rel="noopener noreferrer">
            <Instagram size={18} /> Follow on Instagram
          </a>
          <a className="btn btn--light" href={SHOP.maps} target="_blank" rel="noopener noreferrer">
            <Navigation size={18} /> Get Directions
          </a>
        </div>

        <p className="contact__alt">
          Second WhatsApp line:{' '}
          <a href={waLink('', SHOP.phones[1].wa)} target="_blank" rel="noopener noreferrer">
            {SHOP.phones[1].display}
          </a>
        </p>
      </div>
    </section>
  )
}
