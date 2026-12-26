import { Star } from 'lucide-react'
import { SHOP, TESTIMONIALS } from '../data.js'

export default function Reviews() {
  return (
    <section className="reviews" id="reviews">
      <div className="container">
        <div className="reviews__ask">
          <h2>Bought something from us?</h2>
          <p>A short Google review helps other customers find the shop.</p>
          <a className="btn btn--ink" href={SHOP.review} target="_blank" rel="noopener noreferrer">
            <Star size={18} aria-hidden="true" /> Write a Google review
          </a>
        </div>
        {TESTIMONIALS.length > 0 && (
          <div className="testimonials">
            {TESTIMONIALS.map((t) => (
              <blockquote key={t.name + t.text}>
                <p>“{t.text}”</p>
                <footer>{t.name}</footer>
              </blockquote>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
