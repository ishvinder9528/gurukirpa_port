import { Sparkles, Scissors, Snowflake, HeartHandshake } from 'lucide-react'
import { WHY } from '../data.js'

const ICONS = { Sparkles, Scissors, Snowflake, HeartHandshake }

export default function WhyUs() {
  return (
    <section className="section">
      <div className="container">
        <header className="section__head">
          <p className="eyebrow">Why Choose Us</p>
          <h2>Fashion You Will Love</h2>
        </header>
        <div className="why-grid">
          {WHY.map((w) => {
            const Icon = ICONS[w.icon]
            return (
              <article key={w.title} className="why">
                <span className="why__icon">
                  <Icon size={26} strokeWidth={1.6} />
                </span>
                <h3>{w.title}</h3>
                <p>{w.text}</p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
