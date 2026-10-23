import { useState } from 'react'
import { MessageCircle, Shirt } from 'lucide-react'
import { CATEGORY_GROUPS, waLink } from '../data.js'

// Photos load from /images/categories/<slug>.jpg. If missing, an elegant placeholder is shown.
function CategoryImage({ slug, name }) {
  const [failed, setFailed] = useState(false)
  if (failed)
    return (
      <div className="cat__ph" role="img" aria-label={`${name} (photo coming soon)`}>
        <Shirt size={40} strokeWidth={1.4} />
      </div>
    )
  return (
    <img
      src={`/images/categories/${slug}.jpg`}
      alt={`${name} at GuruKirpa Collection`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}

export default function Categories() {
  return (
    <section id="collections" className="section section--cream">
      <div className="container">
        <header className="section__head">
          <p className="eyebrow">Shop by Category</p>
          <h2>Our Collections</h2>
          <p className="muted">Winter warmth, ethnic elegance and modern everyday styles.</p>
        </header>

        {CATEGORY_GROUPS.map((group) => (
          <div key={group.title} className="cat-group">
            <div className="cat-group__head">
              <h3>{group.title}</h3>
              <p className="muted">{group.blurb}</p>
            </div>
            <div className="cat-grid">
              {group.items.map((c) => (
                <article key={c.slug} className="cat">
                  <div className="cat__img">
                    <CategoryImage slug={c.slug} name={c.name} />
                    {c.tag && <span className="cat__tag">{c.tag}</span>}
                  </div>
                  <div className="cat__body">
                    <h4>{c.name}</h4>
                    <p>{c.desc}</p>
                    <a
                      className="btn btn--outline btn--sm"
                      href={waLink(`Hello GuruKirpa Collection, I would like to enquire about ${c.name}.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle size={16} /> Enquire on WhatsApp
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ))}
        <p className="note">Availability and prices on request. Message us on WhatsApp or visit the shop.</p>
      </div>
    </section>
  )
}
