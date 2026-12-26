import { Link } from 'react-router'
import { ProductGrid } from './ProductGrid.jsx'
import { useProducts } from '../lib/api.js'
import { homePicks } from '../lib/catalogue.js'

// Hidden until there are products to show.
export default function NewArrivals() {
  const { products } = useProducts()
  if (!products.length) return null
  return (
    <section className="section" id="arrivals">
      <div className="container">
        <div className="section__head">
          <h2>New arrivals</h2>
          <Link className="btn btn--line" to="/shop" viewTransition>
            See everything
          </Link>
        </div>
        <ProductGrid products={homePicks(products)} />
      </div>
    </section>
  )
}
