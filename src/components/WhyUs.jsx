import { Gem, MessagesSquare, Scissors, Snowflake } from 'lucide-react'
import { WHY } from '../data.js'

const ICONS = [Gem, Scissors, Snowflake, MessagesSquare]

export default function WhyUs() {
  return (
    <section className="section" id="why">
      <div className="container why-panel">
        <h2>Why shop with us</h2>
        <ul className="why">
          {WHY.map((w, i) => {
            const Icon = ICONS[i]
            return (
              <li key={w.title}>
                {Icon && <Icon size={28} strokeWidth={1.4} aria-hidden="true" />}
                <h3>{w.title}</h3>
                <p>{w.text}</p>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
