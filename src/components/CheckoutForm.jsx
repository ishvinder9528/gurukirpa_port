import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import Field from './Field.jsx'
import OrderTotals from './OrderTotals.jsx'
import ProductPhoto from './ProductPhoto.jsx'
import { loadProducts } from '../lib/api.js'
import { endLogin, userRpc } from '../lib/auth.js'
import { sendOrderEmails } from '../lib/orderEmails.js'
import { clearCart, rememberOrder } from '../lib/cart.js'
import { formatPrice } from '../lib/catalogue.js'
import { checkDetails, cleanPhone, messageFor, STATES } from '../lib/order.js'
import { useDeliveryCharge } from '../lib/useDeliveryCharge.js'

// Kept until the tab is closed, so a refresh doesn't lose what was typed.
const DRAFT = 'gurukirpa-checkout'
const EMPTY = { name: '', phone: '', address: '', pincode: '', city: '', state: '', note: '' }
const readDraft = () => {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT)) ?? {}
  } catch {
    return {}
  }
}
const saveDraft = (draft) => {
  try {
    sessionStorage.setItem(DRAFT, JSON.stringify(draft))
  } catch {
    // Storage can be blocked; checkout still works without the draft.
  }
}

const DELIVERY_TEXT = {
  waiting: 'Enter PIN code and state',
  loading: 'Checking…',
  none: 'Not available',
  error: 'Couldn’t check',
}

export default function CheckoutForm({ cart, user, pickupEnabled }) {
  const navigate = useNavigate()
  const form = useRef(null)
  const [draft, setDraft] = useState(() => {
    const saved = readDraft()
    return { ...saved, details: { ...EMPTY, ...saved.details, name: saved.details?.name || user.name } }
  })
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState(null)
  const [sending, setSending] = useState(false)

  const details = { ...EMPTY, ...draft.details }
  const pickup = pickupEnabled && draft.pickup === true
  const fulfilment = pickup ? 'pickup' : 'delivery'
  const delivery = useDeliveryCharge({ pickup, state: details.state, pincode: details.pincode, subtotal: cart.subtotal })
  const total = delivery.status === 'ok' ? cart.subtotal + delivery.charge : null

  useEffect(() => saveDraft(draft), [draft])

  const field = (name) => ({
    name,
    value: details[name],
    error: errors[name],
    onChange: (e) => {
      const { value } = e.target
      setDraft((old) => ({ ...old, details: { ...EMPTY, ...old.details, [name]: value } }))
      setErrors((old) => ({ ...old, [name]: undefined }))
    },
  })

  const submit = async (e) => {
    e.preventDefault()
    if (sending) return
    setProblem(null)
    const found = checkDetails(details, fulfilment)
    setErrors(found)
    const firstBad = Object.keys(found)[0]
    if (firstBad) return form.current.elements[firstBad].focus()
    if (total == null) return setProblem(delivery.status === 'none' ? 'NO_DELIVERY' : delivery.status === 'loading' ? 'WAIT' : 'NETWORK')

    const order = {
      p_items: cart.items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
      p_customer: details,
      p_fulfilment: fulfilment,
      p_expected_total: total,
    }
    // Sending the same order again after a lost connection reuses its id, so it can't be placed twice.
    const contents = JSON.stringify(order)
    const requestId = draft.request?.contents === contents ? draft.request.id : crypto.randomUUID()
    const nextDraft = { ...draft, request: { id: requestId, contents } }
    setDraft(nextDraft)
    saveDraft(nextDraft)

    setSending(true)
    try {
      const placed = await userRpc('place_order', { p_request_id: requestId, ...order })
      sendOrderEmails()
      rememberOrder(placed.number, cleanPhone(details.phone))
      saveDraft({ details: { ...details, note: '' }, pickup: draft.pickup })
      await navigate(`/order/${placed.number}`, { replace: true, state: { placed: true } })
      clearCart()
      loadProducts()
    } catch (error) {
      setProblem(error.code)
      setSending(false)
      if (['OUT_OF_STOCK', 'ITEM_UNAVAILABLE', 'TOTAL_CHANGED'].includes(error.code)) loadProducts()
      if (error.code === 'TOTAL_CHANGED') delivery.reload()
      if (error.code === 'LOGIN_REQUIRED') endLogin().catch(() => {})
    }
  }

  return (
    <form className="checkout" ref={form} onSubmit={submit} noValidate>
      <div className="checkout__fields">
        {pickupEnabled && (
          <fieldset className="options">
            <legend>How would you like to get it?</legend>
            {[
              [false, 'Deliver to me'],
              [true, 'I’ll collect from the shop'],
            ].map(([value, label]) => (
              <label key={label}>
                <input type="radio" name="pickup" checked={pickup === value} onChange={() => setDraft((old) => ({ ...old, pickup: value }))} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        )}

        <Field label="Your name" autoComplete="name" maxLength={80} {...field('name')} />
        <Field label="Mobile number" hint="We’ll call or WhatsApp you about the order on this number." type="tel" inputMode="tel" autoComplete="tel" maxLength={20} {...field('phone')} />

        {!pickup && (
          <>
            <Field as="textarea" label="Address" hint="House number, street, area and landmark" rows={3} autoComplete="street-address" maxLength={300} {...field('address')} />
            <div className="field-pair">
              <Field label="PIN code" inputMode="numeric" autoComplete="postal-code" maxLength={6} {...field('pincode')} />
              <Field label="Town or city" autoComplete="address-level2" maxLength={80} {...field('city')} />
            </div>
            <Field as="select" label="State" autoComplete="address-level1" {...field('state')}>
              <option value="">Choose your state</option>
              {STATES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Field>
          </>
        )}
        <Field as="textarea" label="Note for the shop (optional)" rows={2} maxLength={300} {...field('note')} />
      </div>

      <aside className="checkout__summary" aria-label="Order summary">
        <h2>Your order</h2>
        <ul>
          {cart.items.map((i) => (
            <li key={i.variant_id}>
              <span className="photo">
                <ProductPhoto image={i.product.product_images[0]} small />
              </span>
              <span>
                {i.quantity} × {i.product.name}
                <span className="cart-line__options">{[i.variant.colour, i.variant.size].filter(Boolean).join(', ')}</span>
              </span>
              <span>{formatPrice(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div role="status">
          <OrderTotals subtotal={cart.subtotal} pickup={pickup} delivery={delivery.status === 'ok' ? delivery.charge : DELIVERY_TEXT[delivery.status]} />
        </div>
        {delivery.status === 'none' && <p className="field__error">{messageFor('NO_DELIVERY')}</p>}
        {delivery.status === 'error' && (
          <button type="button" className="link-btn" onClick={delivery.reload}>Check delivery again</button>
        )}
        <button className="btn btn--rani btn--wide" disabled={sending}>
          {sending ? 'Placing your order…' : total == null ? 'Place order' : `Place order, ${formatPrice(total)}`}
        </button>
        {problem && (
          <p className="field__error" role="alert">
            {problem === 'WAIT' ? 'Still checking the delivery charge. Try again in a moment.' : messageFor(problem)}
          </p>
        )}
        <p className="hint">You’ll pay by UPI on the next page. We pack your order once the payment arrives. See our <a href="/policies/terms" target="_blank">terms</a>, <a href="/policies/returns" target="_blank">returns</a> and <a href="/policies/privacy" target="_blank">privacy</a> pages.</p>
      </aside>
    </form>
  )
}
