import { useCallback, useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router'
import { Check, MessageCircle, RefreshCw } from 'lucide-react'
import OrderTotals from '../components/OrderTotals.jsx'
import ProductPhoto from '../components/ProductPhoto.jsx'
import TrackForm from '../components/TrackForm.jsx'
import UpiPayment from '../components/UpiPayment.jsx'
import { waLink } from '../data.js'
import { rpc } from '../lib/api.js'
import { rememberOrder, useMyOrders } from '../lib/cart.js'
import { formatPrice } from '../lib/catalogue.js'
import { messageFor, orderMessage, orderSteps } from '../lib/order.js'
import { usePageMeta } from '../lib/usePageMeta.js'

const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })

export default function Order() {
  const { number } = useParams()
  usePageMeta('Your order', 'Order status and payment.', { noindex: true })
  const phone = useMyOrders().find((o) => o.number === number)?.phone
  return (
    <section className="page">
      <div className="container">
        {phone ? (
          <OrderStatus key={number} number={number} phone={phone} />
        ) : (
          <>
            <h1>Find your order</h1>
            <div className="checkout-body">
              <TrackForm number={number} onFound={(order, mobile) => rememberOrder(order.number, mobile)} />
            </div>
          </>
        )}
      </div>
    </section>
  )
}

function OrderStatus({ number, phone }) {
  const justPlaced = useLocation().state?.placed
  const [order, setOrder] = useState(null)
  const [problem, setProblem] = useState(null)

  const load = useCallback(async () => {
    try {
      const found = await rpc('track_order', { p_number: number, p_phone: phone })
      setOrder(found)
      setProblem(found ? null : 'We couldn’t find this order.')
    } catch (error) {
      setProblem(messageFor(error.code))
    }
  }, [number, phone])

  // Also checks again when the customer comes back from their UPI app.
  useEffect(() => {
    load()
    const onShow = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [load])

  if (!order)
    return (
      <>
        <h1>Order {number}</h1>
        {problem ? (
          <div className="notice checkout-body" role="alert">
            <p>{problem}</p>
            <button className="btn btn--line" onClick={load}>Try again</button>
          </div>
        ) : (
          <p className="checkout-body" role="status">Loading your order…</p>
        )}
      </>
    )

  const unpaid = order.status === 'pending_payment' && order.payment_status === 'unpaid'
  const contact = (
    <div className="actions order-contact">
      <a className={`btn ${unpaid ? 'btn--line' : 'btn--whatsapp'}`} href={waLink(orderMessage(order))} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={18} aria-hidden="true" /> {order.payment_status === 'submitted' ? 'Tell us on WhatsApp' : 'Message us about this order'}
      </a>
      <button className="btn btn--line" onClick={load}>
        <RefreshCw size={18} aria-hidden="true" /> Refresh
      </button>
    </div>
  )
  return (
    <>
      <h1>{heading(order, justPlaced)}</h1>
      <p className="lead order-number">Order {order.number}</p>
      <p className="order-note">{explain(order)}</p>
      {!unpaid && contact}
      {problem && <p className="field__error" role="alert">{problem}</p>}

      <div className="order">
        <div>
          {unpaid && <UpiPayment order={order} phone={phone} onPaid={setOrder} />}
          {unpaid && contact}
          {order.status !== 'cancelled' && !unpaid && (
            <ol className="steps">
              {orderSteps(order).map((s) => (
                <li key={s.id} className={s.done ? 'is-done' : undefined} aria-current={s.current ? 'step' : undefined}>
                  <span className="steps__mark">{s.done && <Check size={16} aria-hidden="true" />}</span>
                  {s.label}
                  <span className="visually-hidden">{s.done ? ' (done)' : ' (not yet)'}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <aside className="checkout__summary" aria-label="Order summary">
          <h2>What you ordered</h2>
          <ul>
            {order.items.map((i) => (
              <li key={`${i.name}-${i.size}-${i.colour}`}>
                <span className="photo">
                  <ProductPhoto image={i.image_path && { path: i.image_path }} small />
                </span>
                <span>
                  {i.quantity} × {i.name}
                  <span className="cart-line__options">{[i.colour, i.size].filter(Boolean).join(', ')}</span>
                </span>
                <span>{formatPrice(i.unit_price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <OrderTotals subtotal={order.subtotal} delivery={order.delivery_charge} pickup={order.fulfilment === 'pickup'} />
        </aside>
      </div>
    </>
  )
}

function heading(order, justPlaced) {
  if (order.status === 'cancelled') return 'Order cancelled'
  if (order.status === 'pending_payment') {
    if (order.payment_status === 'submitted') return 'We’re checking your payment'
    return justPlaced ? 'Order placed. Now pay by UPI' : 'Waiting for your payment'
  }
  return { confirmed: 'Payment received', packed: order.fulfilment === 'pickup' ? 'Ready to collect' : 'Packed', shipped: 'On its way', delivered: order.fulfilment === 'pickup' ? 'Collected' : 'Delivered' }[order.status]
}

function explain(order) {
  if (order.status === 'cancelled')
    return order.payment_status === 'refunded'
      ? 'Your payment has been refunded.'
      : 'If you have already paid, message us on WhatsApp with this order number.'
  if (order.status === 'pending_payment')
    return order.payment_status === 'submitted'
      ? 'Thank you. The shop will confirm your order once the money arrives.'
      : `We’re holding your items until ${dateTime.format(new Date(order.expires_at))}. After that an unpaid order is cancelled.`
  if (order.status === 'confirmed') return 'Thank you. We’re getting your order ready.'
  if (order.status === 'packed') return order.fulfilment === 'pickup' ? 'Come to the shop with your order number.' : 'Your order is packed and will be sent soon.'
  if (order.status === 'shipped' && (order.courier || order.tracking_number))
    return `Sent with ${order.courier || 'courier'}${order.tracking_number ? `. Tracking number: ${order.tracking_number}` : ''}.`
  if (order.status === 'shipped') return 'Your order has been sent.'
  return 'We hope you love it.'
}
