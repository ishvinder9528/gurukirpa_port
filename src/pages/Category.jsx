import { MessageCircle } from 'lucide-react'
import { Link, useParams } from 'react-router'
import CategoryImage from '../components/CategoryImage.jsx'
import CategoryThumbs from '../components/CategoryThumbs.jsx'
import ProductBrowser from '../components/ProductBrowser.jsx'
import { LoadError } from '../components/ProductGrid.jsx'
import NotFound from './NotFound.jsx'
import { waLink } from '../data.js'
import { useProducts } from '../lib/api.js'
import { categoryText } from '../lib/pageText.js'
import { useCategories } from '../lib/site.js'
import { usePageMeta } from '../lib/usePageMeta.js'

export default function Category() {
  const { category: slug } = useParams()
  const { groups, ready } = useCategories()
  const group = groups.find((g) => g.items.some((c) => c.slug === slug))
  if (!group) return ready ? <NotFound /> : <section className="page"><p className="container" role="status">Loading…</p></section>
  return <CategoryView group={group} category={group.items.find((c) => c.slug === slug)} />
}

function CategoryView({ group, category }) {
  usePageMeta(...categoryText(category))
  const { status, products } = useProducts()
  const hasProducts = products.some((p) => p.category_slug === category.slug)
  const others = group.items.filter((c) => c.slug !== category.slug)

  return (
    <section className="page">
      <div className="container">
        <div className={`category ${hasProducts ? 'category--short' : ''}`}>
          <div className="photo category__photo">
            <CategoryImage key={category.slug} category={category} alt={category.name} eager large />
          </div>
          <div className="category__text">
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link to="/shop" viewTransition>Shop</Link>
              <Link to={`/shop?group=${group.id}`} viewTransition>{group.title}</Link>
            </nav>
            <h1>{category.name}</h1>
            {category.desc && <p className="lead">{category.desc}</p>}
            {category.tag && <p className="category-tag">{category.tag}</p>}
            {!hasProducts && status !== 'loading' && <p>Message us for available designs, sizes and prices.</p>}
            <div className="actions">
              <a
                className="btn btn--whatsapp"
                href={waLink(`Hello GuruKirpa Collection, I would like to enquire about ${category.name}.`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={18} aria-hidden="true" /> Ask about {category.name}
              </a>
            </div>
          </div>
        </div>

        {status === 'error' && <LoadError />}
        {hasProducts && <ProductBrowser products={products} categories={[category.slug]} />}

        {others.length > 0 && (
          <>
            <h2 className="more-title">More from {group.title}</h2>
            <CategoryThumbs categories={others} />
          </>
        )}
      </div>
    </section>
  )
}
