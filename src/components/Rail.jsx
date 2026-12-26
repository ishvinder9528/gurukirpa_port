import CategoryLink from './CategoryLink.jsx'
import { useCategories } from '../lib/site.js'

export default function Rail() {
  const { categories } = useCategories()
  if (!categories.length) return null
  return (
    <section className="section" id="categories">
      <div className="container">
        <h2>Shop by category</h2>
        <ul className="arches">
          {categories.map((category, i) => (
            <li key={category.slug} data-category={category.slug}>
              <CategoryLink category={category} className="arch-link" eager={i < 4} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
