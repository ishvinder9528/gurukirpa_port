import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Plus } from 'lucide-react'
import ProductPhoto from '../components/ProductPhoto.jsx'
import { Problem } from './OrdersPage.jsx'
import { loadAllProducts, useLoad } from './client.js'
import { isLow, stockOf } from './rules.js'
import { formatPrice, priceOf } from '../lib/catalogue.js'

export default function ProductsPage() {
  const { data: products, error, reload } = useLoad(loadAllProducts)
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState('')
  const lowOnly = params.get('low') === '1'
  const words = text.trim().toLowerCase()
  const shown = (products ?? []).filter((p) => (!lowOnly || isLow(p)) && `${p.name} ${p.category_slug}`.toLowerCase().includes(words))

  return (
    <>
      <div className="admin-title">
        <h1>Products</h1>
        <Link className="btn btn--rani" to="/admin/products/new"><Plus size={18} aria-hidden="true" /> Add product</Link>
      </div>
      {error && <Problem text={error} retry={reload} />}
      {!products && !error && <p role="status">Loading products…</p>}
      {products?.length === 0 && <p className="notice">No products yet. Add your first one with a photo, price and stock.</p>}
      {products?.length > 0 && (
        <>
          <label className="choice">
            <span>Find a product</span>
            <input type="search" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <div className="filters" role="group" aria-label="Show products">
            <button aria-pressed={!lowOnly} onClick={() => setParams({}, { replace: true })}>All {products.length}</button>
            <button aria-pressed={lowOnly} onClick={() => setParams({ low: 1 }, { replace: true })}>Low stock {products.filter(isLow).length}</button>
          </div>
          {shown.length === 0 && <p className="notice">No product matches that.</p>}
          <ul className="rows rows--photo">
            {shown.map((p) => (
              <li key={p.id}>
                <Link to={`/admin/products/${p.id}`}>
                  <span className="photo"><ProductPhoto image={[...p.product_images].sort((a, b) => a.sort - b.sort)[0]} small /></span>
                  <span>
                    <strong>{p.name}</strong>
                    <small>{priceOf(p) == null ? 'No price' : formatPrice(priceOf(p))}{!p.visible && ', hidden'}</small>
                  </span>
                  <span>
                    <strong>{stockOf(p)}</strong>
                    <small>{stockOf(p) === 0 ? 'sold out' : 'in stock'}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
