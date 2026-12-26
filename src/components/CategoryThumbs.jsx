import { Link } from 'react-router'
import CategoryImage from './CategoryImage.jsx'

export default function CategoryThumbs({ categories }) {
  return (
    <ul className="thumbs">
      {categories.map((c) => (
        <li key={c.slug}>
          <Link to={`/shop/${c.slug}`} viewTransition>
            <span className="photo">
              <CategoryImage category={c} />
            </span>
            <span className="category-name">{c.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
