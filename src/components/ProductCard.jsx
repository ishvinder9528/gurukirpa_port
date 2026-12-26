import { Link, useLocation, useViewTransitionState } from 'react-router'
import Price from './Price.jsx'
import ProductPhoto from './ProductPhoto.jsx'
import WishlistButton from './WishlistButton.jsx'
import { isSoldOut } from '../lib/catalogue.js'

export default function ProductCard({ product, eager }) {
  const to = `/product/${product.slug}`
  // On a product page the large photo already uses this transition, and only one element may.
  const onProductPage = useLocation().pathname.startsWith('/product/')
  const opening = useViewTransitionState(to) && !onProductPage
  const [first, second] = product.product_images
  const soldOut = isSoldOut(product)

  return (
    <li className="product-card">
      <Link className="shop-item" to={to} viewTransition>
        <span className="photo" style={opening ? { viewTransitionName: 'product-photo' } : undefined}>
          <ProductPhoto image={first} small eager={eager} />
          {second && (
            <span className="photo__second">
              <ProductPhoto image={second} small />
            </span>
          )}
          {soldOut && <span className="flag">Sold out</span>}
          {!soldOut && product.sale_price != null && <span className="flag flag--sale">Sale</span>}
        </span>
        <span className="product-card__name">{product.name}</span>
        <Price product={product} />
      </Link>
      <WishlistButton product={product} className="product-card__heart" />
    </li>
  )
}
