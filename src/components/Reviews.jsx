import { Star } from 'lucide-react'
import { SHOP, TESTIMONIALS } from '../data.js'

export default function Reviews() {
  return (
    <section className="section">
      <div className="container reviews">
        <header className="section__head">
          <p className="eyebrow">
            <Star size={16} /> Reviews
          </p>
          <h2>Your Experience Matters</h2>
          <p className="muted">
            Shopped with us? Your feedback helps other customers find us and helps us serve you better.
          </p>
        </header>

        {TESTIMONIALS.length > 0 && (
          <div className="testimonials">
            {TESTIMONIALS.map((t, i) => (
              <blockquote key={i}>
                <p>“{t.text}”</p>
                <footer>{t.name}</footer>
              </blockquote>
            ))}
          </div>
        )}

        <div className="center">
          <a className="btn btn--primary" href={SHOP.review} target="_blank" rel="noopener noreferrer">
            <Star size={18} /> Write a Google Review
          </a>
        </div>
      </div>
    </section>
  )
}
