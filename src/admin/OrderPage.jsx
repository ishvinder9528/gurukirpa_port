import { useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router'
import { MessageCircle, Phone } from 'lucide-react'
import Field from '../components/Field.jsx'
import OrderTotals from '../components/OrderTotals.jsx'
import ProductPhoto from '../components/ProductPhoto.jsx'
import { Problem } from './OrdersPage.jsx'
import { db, explain, run } from './client.js'
import { canCancel, canRefund, customerMessage, groupOf, nextStep, sameReference } from './rules.js'
import { waLink } from '../data.js'
import { formatPrice } from '../lib/catalogue.js'
import { sendOrderEmails } from '../lib/orderEmails.js'

const when = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

export default function OrderPage() {
  const { number } = useParams()
  const { data: orders, error, reload } = useOutletContext()
  if (!orders) return error ? <Problem text={error} retry={reload} /> : <p role="status">Loading order…</p>
  const order = orders.find((o) => o.number === number)
  if (!order) return <Problem text="This order wasn’t found among the latest 500." retry={reload} />
  return <OrderDetails key={order.id} order={order} orders={orders} reload={reload} />
}

function OrderDetails({ order, orders, reload }) {
  const [courier, setCourier] = useState('')
  const [tracking, setTracking] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(null)
  const step = nextStep(order)
  const repeats = sameReference(order, orders)
  const waiting = order.status === 'pending_payment'

  const act = async (query) => {
    setBusy(true)
    setProblem(null)
    try {
      await run(query())
      sendOrderEmails()
    } catch (error) {
      setProblem(explain(error))
    }
    await reload()
    setBusy(false)
  }
  const move = (status) =>
    act(() => db.rpc('admin_set_order_status', { p_order_id: order.id, p_status: status, p_courier: courier || null, p_tracking_number: tracking || null }))

  const next = () => {
    if (waiting && !window.confirm(`Have you seen ${formatPrice(order.total)} arrive in your bank or UPI app?`)) return
    move(step.status)
  }
  const cancel = () => {
    const paid = order.payment_status !== 'unpaid' ? ' If the customer has paid, you need to send the money back yourself.' : ''
    if (window.confirm(`Cancel order ${order.number}? The items go back into stock.${paid}`)) move('cancelled')
  }

  return (
    <>
      <p className="crumbs"><Link to={`/admin?show=${groupOf(order)?.id}`}>Orders</Link></p>
      <h1>{order.customer_name}</h1>
      <p className="lead">{order.number}, {when.format(new Date(order.created_at))}</p>

      <section className="card card--next">
        <h2>{groupOf(order)?.label}</h2>
        {waiting && (
          <p>
            {order.upi_ref ? (
              <>The customer says they paid. Look in your bank or UPI app for <strong>{formatPrice(order.total)}</strong> with reference <strong className="ref">{order.upi_ref}</strong>.</>
            ) : (
              <>No payment reference yet. This order cancels itself on {when.format(new Date(order.expires_at))} if it stays unpaid.</>
            )}
          </p>
        )}
        {repeats.length > 0 && (
          <p className="field__error" role="alert">
            Careful: the same reference was used on {repeats.map((o) => o.number).join(', ')}. One payment can only cover one order.
          </p>
        )}
        {step?.status === 'shipped' && (
          <div className="field-pair">
            <Field label="Courier (optional)" value={courier} maxLength={60} onChange={(e) => setCourier(e.target.value)} />
            <Field label="Tracking number (optional)" value={tracking} maxLength={60} onChange={(e) => setTracking(e.target.value)} />
          </div>
        )}
        {order.status === 'shipped' && (order.courier || order.tracking_number) && <p>{[order.courier, order.tracking_number].filter(Boolean).join(', ')}</p>}
        {order.payment_status === 'refunded' && <p>Refunded.</p>}
        <div className="actions">
          {step && <button className="btn btn--rani" disabled={busy} onClick={next}>{busy ? 'Saving…' : step.label}</button>}
          {canRefund(order) && (
            <button
              className="btn btn--line"
              disabled={busy}
              onClick={() => window.confirm(`Have you sent ${formatPrice(order.total)} back to the customer?`) && act(() => db.rpc('admin_mark_refunded', { p_order_id: order.id }))}
            >
              Mark as refunded
            </button>
          )}
          {canCancel(order) && <button className="link-btn" disabled={busy} onClick={cancel}>Cancel order</button>}
        </div>
        {problem && <p className="field__error" role="alert">{problem}</p>}
      </section>

      <div className="actions">
        <a className="btn btn--whatsapp" href={waLink(customerMessage(order), `91${order.phone}`)} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={18} aria-hidden="true" /> Send update on WhatsApp
        </a>
        <a className="btn btn--line" href={`tel:+91${order.phone}`}>
          <Phone size={18} aria-hidden="true" /> {order.phone}
        </a>
      </div>

      <div className="admin-two">
        <section className="card">
          <h2>{order.fulfilment === 'pickup' ? 'Collecting from the shop' : 'Send to'}</h2>
          {order.fulfilment === 'delivery' && (
            <address>
              {order.customer_name}<br />
              {order.address}<br />
              {order.city}, {order.state} {order.pincode}<br />
              Phone: {order.phone}
            </address>
          )}
          {order.customer_note && <p><strong>Note:</strong> {order.customer_note}</p>}
        </section>
        <section className="checkout__summary">
          <h2>Items</h2>
          <ul>
            {order.order_items.map((i) => (
              <li key={i.id}>
                <span className="photo"><ProductPhoto image={i.image_path && { path: i.image_path }} small /></span>
                <span>
                  {i.quantity} × {i.name}
                  <span className="cart-line__options">{[i.colour, i.size].filter(Boolean).join(', ')}</span>
                </span>
                <span>{formatPrice(i.unit_price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <OrderTotals subtotal={order.subtotal} delivery={order.delivery_charge} pickup={order.fulfilment === 'pickup'} />
        </section>
      </div>
    </>
  )
}
