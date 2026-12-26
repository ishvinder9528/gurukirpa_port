import { Link } from 'react-router'
import { usePageMeta } from '../lib/usePageMeta.js'

export default function NotFound() {
  usePageMeta('Page not found', 'This page does not exist.', { noindex: true })
  return (
    <section className="page">
      <div className="container empty">
        <h1>We couldn’t find that page</h1>
        <p>It may have moved. You can still browse everything from the shop.</p>
        <Link className="btn btn--rani" to="/shop" viewTransition>
          Go to the shop
        </Link>
      </div>
    </section>
  )
}
