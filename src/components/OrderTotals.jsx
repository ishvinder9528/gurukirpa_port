import { formatPrice } from '../lib/catalogue.js'

// `delivery` is a number, or a short text such as "Enter your PIN code".
export default function OrderTotals({ subtotal, delivery, pickup }) {
  const known = typeof delivery === 'number'
  return (
    <dl className="totals">
      <div>
        <dt>Subtotal</dt>
        <dd>{formatPrice(subtotal)}</dd>
      </div>
      <div>
        <dt>{pickup ? 'Shop pickup' : 'Delivery'}</dt>
        <dd>{known ? (delivery === 0 ? 'Free' : formatPrice(delivery)) : delivery}</dd>
      </div>
      <div className="totals__total">
        <dt>Total</dt>
        <dd>{known ? formatPrice(subtotal + delivery) : formatPrice(subtotal)}</dd>
      </div>
    </dl>
  )
}
