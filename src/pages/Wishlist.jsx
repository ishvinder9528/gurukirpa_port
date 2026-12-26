import { Link } from 'react-router'
import { GridLoading, LoadError, ProductGrid } from '../components/ProductGrid.jsx'
import { useProducts } from '../lib/api.js'
import { usePageMeta } from '../lib/usePageMeta.js'
import { useWishlist } from '../lib/wishlist.js'

export default function Wishlist() {
  usePageMeta('Wishlist', 'The pieces you have saved.', { noindex: true })
  const ids = useWishlist()
  const { status, products } = useProducts()
  const saved = ids.map((id) => products.find((p) => p.id === id)).filter(Boolean)

  return (
    <section className="page">
      <div className="container">
        <h1>Your wishlist</h1>
        <p className="lead">Saved on this device.</p>
        <div className="wishlist">
          {ids.length > 0 && status === 'loading' && <GridLoading />}
          {ids.length > 0 && status === 'error' && <LoadError />}
          {saved.length > 0 && <ProductGrid products={saved} />}
          {(ids.length === 0 || (status === 'ok' && saved.length === 0)) && (
            <div className="notice">
              <p>Nothing saved yet. Tap the heart on anything you like and it will wait for you here.</p>
              <Link className="btn btn--rani" to="/shop" viewTransition>
                Go to the shop
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
