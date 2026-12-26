import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { MessageCircle } from 'lucide-react'
import CheckoutForm from '../components/CheckoutForm.jsx'
import SignIn from '../components/SignIn.jsx'
import { LoadError } from '../components/ProductGrid.jsx'
import { waLink } from '../data.js'
import { getSettings, loadProducts, useProducts } from '../lib/api.js'
import { useUser } from '../lib/auth.js'
import { showCart, useCart } from '../lib/cart.js'
import { cartMessage, fillCart } from '../lib/order.js'
import { usePageMeta } from '../lib/usePageMeta.js'

export default function Checkout() {
  usePageMeta('Checkout', 'Place your order with GuruKirpa Collection.', { noindex: true })
  const lines = useCart()
  const user = useUser()
  const { status, products } = useProducts()
  const [settings, setSettings] = useState(null)
  const [failed, setFailed] = useState(false)
  const cart = fillCart(lines, products)

  const load = () => {
    setFailed(false)
    getSettings().then(setSettings, () => setFailed(true))
  }
  useEffect(() => {
    load()
    loadProducts()
  }, [])

  return (
    <section className="page">
      <div className="container">
        <h1>Checkout</h1>
        <div className="checkout-body">
          {lines.length === 0 ? (
            <div className="notice">
              <p>Your cart is empty.</p>
              <Link className="btn btn--rani" to="/shop" viewTransition>Go to the shop</Link>
            </div>
          ) : status === 'error' ? (
            <LoadError />
          ) : failed ? (
            <div className="notice" role="alert">
              <p>Checkout didn’t load. Check your connection and try again.</p>
              <button className="btn btn--line" onClick={load}>Try again</button>
            </div>
          ) : status === 'loading' || !settings ? (
            <p role="status">Loading checkout…</p>
          ) : !cart.ready ? (
            <div className="notice" role="alert">
              <p>Something in your cart has sold out or changed.</p>
              <button className="btn btn--rani" onClick={() => showCart(true)}>Check your cart</button>
            </div>
          ) : !settings.upi_id ? (
            <div className="notice">
              <p>Online payment isn’t open yet. Send us your cart on WhatsApp and we’ll take the order there.</p>
              <a className="btn btn--whatsapp" href={waLink(cartMessage(cart))} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={18} aria-hidden="true" /> Order on WhatsApp
              </a>
            </div>
          ) : user.status === 'loading' ? (
            <p role="status">Loading checkout…</p>
          ) : user.status === 'out' ? (
            <div className="empty">
              <h2>Sign in to order</h2>
              <p>Your cart is saved. After signing in you’ll come straight back here.</p>
              <SignIn next="/checkout" message={cartMessage(cart)} />
            </div>
          ) : (
            <CheckoutForm cart={cart} user={user.user} pickupEnabled={settings.pickup_enabled} />
          )}
        </div>
      </div>
    </section>
  )
}
