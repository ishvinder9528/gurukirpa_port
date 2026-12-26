import { Link, useSearchParams } from 'react-router'
import CategoryLink from '../components/CategoryLink.jsx'
import CategoryThumbs from '../components/CategoryThumbs.jsx'
import ProductBrowser from '../components/ProductBrowser.jsx'
import { GridLoading, LoadError } from '../components/ProductGrid.jsx'
import { useProducts } from '../lib/api.js'
import { PAGE_TEXT } from '../lib/pageText.js'
import { useCategories } from '../lib/site.js'
import { usePageMeta } from '../lib/usePageMeta.js'

export default function Shop() {
  usePageMeta(...PAGE_TEXT.shop)
  const [params] = useSearchParams()
  const { groups } = useCategories()
  const selected = groups.find((g) => g.id === params.get('group'))
  const categories = (selected ? [selected] : groups).flatMap((g) => g.items)
  const { status, products } = useProducts()

  return (
    <section className="page">
      <div className="container">
        <h1>{selected ? selected.title : 'The whole shop'}</h1>
        <p className="lead">{selected ? selected.blurb : 'Winter warmth, ethnic elegance and modern everyday styles.'}</p>

        <nav className="filters" aria-label="Filter categories">
          <Link to="/shop" preventScrollReset aria-current={selected ? undefined : 'true'}>
            Everything
          </Link>
          {groups.map((g) => (
            <Link key={g.id} to={`/shop?group=${g.id}`} preventScrollReset aria-current={g === selected ? 'true' : undefined}>
              {g.title}
            </Link>
          ))}
        </nav>

        {status === 'loading' && <GridLoading />}
        {status === 'error' && <LoadError />}
        {products.length > 0 ? (
          <>
            <CategoryThumbs categories={categories} />
            <ProductBrowser products={products} categories={selected && categories.map((c) => c.slug)} />
          </>
        ) : (
          status !== 'loading' && (
            <ul className="shop-grid">
              {categories.map((c, i) => (
                <li key={c.slug}>
                  <CategoryLink category={c} className="shop-item" eager={i < 4} />
                </li>
              ))}
            </ul>
          )
        )}
      </div>
    </section>
  )
}
