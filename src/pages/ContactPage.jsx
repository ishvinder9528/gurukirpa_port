import { Instagram, MessageCircle, Phone } from 'lucide-react'
import VisitShop from '../components/VisitShop.jsx'
import { SHOP, waLink } from '../data.js'
import { PAGE_TEXT } from '../lib/pageText.js'
import { usePageMeta } from '../lib/usePageMeta.js'

export default function ContactPage() {
  usePageMeta(...PAGE_TEXT.contact)
  return (
    <>
      <section className="contact">
        <div className="container">
          <h1>Call, message or drop in</h1>
          <p className="lead">Ask us about new arrivals, sizes, prices and orders.</p>
          <ul className="lines">
            {SHOP.phones.map((p) => (
              <li key={p.tel}>
                <span className="lines__number">{p.display}</span>
                <span className="actions">
                  <a className="btn btn--line" href={`tel:${p.tel}`} aria-label={`Call ${p.display}`}>
                    <Phone size={18} aria-hidden="true" /> Call
                  </a>
                  <a
                    className="btn btn--rani"
                    href={waLink('Hello GuruKirpa Collection, I would like to enquire.', p.wa)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`WhatsApp ${p.display}`}
                  >
                    <MessageCircle size={18} aria-hidden="true" /> WhatsApp
                  </a>
                </span>
              </li>
            ))}
            <li>
              <span className="lines__number">@gurukirpa.13</span>
              <span className="actions">
                <a className="btn btn--line" href={SHOP.instagram} target="_blank" rel="noopener noreferrer">
                  <Instagram size={18} aria-hidden="true" /> Open Instagram
                </a>
              </span>
            </li>
          </ul>
        </div>
      </section>
      <VisitShop />
    </>
  )
}
