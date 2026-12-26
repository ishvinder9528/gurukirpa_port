import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { Link } from 'react-router'
import CartLine from './CartLine.jsx'
import { LoadError } from './ProductGrid.jsx'
import { loadProducts, useProducts } from '../lib/api.js'
import { showCart, useCart, useCartOpen } from '../lib/cart.js'
import { formatPrice } from '../lib/catalogue.js'
import { fillCart } from '../lib/order.js'

export default function CartPanel() {
  const open = useCartOpen()
  const dialog = useRef(null)

  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal()
    if (!open && dialog.current.open) dialog.current.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      className="panel"
      aria-labelledby="cart-title"
      onClose={() => showCart(false)}
      onClick={(e) => e.target === e.currentTarget && showCart(false)}
    >
      <div className="panel__inner">
        <div className="panel__head">
          <h2 id="cart-title">Your cart</h2>
          <button className="icon-btn" aria-label="Close cart" onClick={() => showCart(false)}>
            <X size={20} />
          </button>
        </div>
        {open && <CartContents />}
      </div>
    </dialog>
  )
}

function CartContents() {
  const lines = useCart()
  const { status, products } = useProducts()
  const cart = fillCart(lines, products)

  // Fresh stock every time the cart is opened.
  useEffect(() => {
    loadProducts()
  }, [])

  if (lines.length === 0)
    return (
      <div className="panel__empty">
        <p>Your cart is empty.</p>
        <Link className="btn btn--rani" to="/shop" onClick={() => showCart(false)}>
          Go to the shop
        </Link>
      </div>
    )
  if (status === 'loading') return <p role="status">Loading your cart…</p>
  if (status === 'error') return <LoadError />

  return (
    <>
      <ul className="panel__lines">
        {cart.items.map((item) => (
          <CartLine key={item.variant_id} item={item} />
        ))}
      </ul>
      <div className="panel__foot">
        <p className="total">
          <span>Subtotal</span> <strong>{formatPrice(cart.subtotal)}</strong>
        </p>
        <p className="hint">Delivery depends on your PIN code and is added at checkout.</p>
        {cart.ready ? (
          <Link className="btn btn--rani btn--wide" to="/checkout" onClick={() => showCart(false)}>
            Go to checkout
          </Link>
        ) : (
          <p className="field__error" role="alert">
            Fix the items marked above to continue.
          </p>
        )}
      </div>
    </>
  )
}
