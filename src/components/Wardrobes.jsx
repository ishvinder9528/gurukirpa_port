import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import SitePhoto from './SitePhoto.jsx'
import { useCategories, useSite } from '../lib/site.js'

export default function Wardrobes() {
  const { site, ready } = useSite()
  const { groups } = useCategories()
  if (!groups.length) return null
  return (
    <section className="section" id="collections">
      <div className="container">
        <h2>What are you dressing for?</h2>
        <div className="collections">
          {groups.map((group) => (
            <article key={group.id} className="collection">
              <span className="photo">{ready && <SitePhoto path={site.collections[group.id]} />}</span>
              <div>
                <h3>
                  <Link to={`/shop?group=${group.id}`} viewTransition>
                    {group.title} <ArrowRight size={20} aria-hidden="true" />
                  </Link>
                </h3>
                <p>{group.blurb}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
