import { Link, useViewTransitionState } from 'react-router'
import CategoryImage from './CategoryImage.jsx'

// While its page opens, the photo grows into the large photo on that page.
export default function CategoryLink({ category, className, eager, children, ...rest }) {
  const to = `/shop/${category.slug}`
  const opening = useViewTransitionState(to)
  return (
    <Link className={className} to={to} viewTransition {...rest}>
      {children}
      <span className="photo arch" style={opening ? { viewTransitionName: 'category-photo' } : undefined}>
        <CategoryImage category={category} eager={eager} />
      </span>
      <span className="category-name">{category.name}</span>
      {category.tag && <span className="category-tag">{category.tag}</span>}
    </Link>
  )
}
