import { Minus, Plus } from 'lucide-react'
import { Link } from 'react-router'
import ProductPhoto from './ProductPhoto.jsx'
import { setQuantity, showCart } from '../lib/cart.js'
import { formatPrice } from '../lib/catalogue.js'
import { MAX_QUANTITY } from '../lib/order.js'

export default function CartLine({ item }) {
  const { product, variant, quantity, unitPrice, problem, variant_id: id } = item
  const name = product?.name ?? 'This item'
  const options = [variant?.colour, variant?.size].filter(Boolean).join(', ')

  return (
    <li className="cart-line">
      <span className="photo">
        <ProductPhoto image={product?.product_images[0]} small />
      </span>
      <div>
        {product ? (
          <Link className="cart-line__name" to={`/product/${product.slug}`} onClick={() => showCart(false)}>
            {name}
          </Link>
        ) : (
          <span className="cart-line__name">{name}</span>
        )}
        {options && <span className="cart-line__options">{options}</span>}
        {problem && <span className="field__error">{problem}</span>}
        <div className="cart-line__row">
          {product && (
            <span className="stepper">
              <button aria-label={`One less ${name}`} disabled={quantity <= 1} onClick={() => setQuantity(id, quantity - 1)}>
                <Minus size={16} />
              </button>
              <span aria-label="Quantity">{quantity}</span>
              <button
                aria-label={`One more ${name}`}
                disabled={quantity >= Math.min(variant.stock, MAX_QUANTITY)}
                onClick={() => setQuantity(id, quantity + 1)}
              >
                <Plus size={16} />
              </button>
            </span>
          )}
          <button className="link-btn" aria-label={`Remove ${name}`} onClick={() => setQuantity(id, 0)}>
            Remove
          </button>
          {unitPrice != null && <strong className="cart-line__price">{formatPrice(unitPrice * quantity)}</strong>}
        </div>
      </div>
    </li>
  )
}
