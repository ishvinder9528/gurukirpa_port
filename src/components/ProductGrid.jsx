import ProductCard from './ProductCard.jsx'
import { retryProducts } from '../lib/api.js'

export function ProductGrid({ products }) {
  return (
    <ul className="shop-grid">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} eager={i < 4} />
      ))}
    </ul>
  )
}

export function GridLoading() {
  return (
    <div className="shop-grid" role="status" aria-label="Loading products">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="photo card-loading" />
      ))}
    </div>
  )
}

export function LoadError() {
  return (
    <div className="notice" role="alert">
      <p>The products didn’t load. Check your connection and try again.</p>
      <button className="btn btn--line" onClick={retryProducts}>
        Try again
      </button>
    </div>
  )
}
