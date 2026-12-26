const STEPS = [
  { title: 'Choose', text: 'Pick your size and colour, then add it to your cart.' },
  { title: 'Pay by UPI', text: 'Sign in with Google, give your address and pay with any UPI app.' },
  { title: 'We send it', text: 'We pack your order once the payment arrives, and deliver all over India.' },
]

// For customers who only knew the shop in Noorpur.
export default function HowToOrder() {
  return (
    <section className="how" aria-labelledby="how-title">
      <div className="container">
        <h2 id="how-title">Our shop is now online</h2>
        <ol className="how__steps">
          {STEPS.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
