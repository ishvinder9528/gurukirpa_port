import { Link } from 'react-router'
import Logo from './Logo.jsx'
import { NAV, SHOP } from '../data.js'
import { POLICIES } from '../lib/policies.js'
import { useCategories, useSite } from '../lib/site.js'

const external = { target: '_blank', rel: 'noopener noreferrer' }

export default function Footer() {
  const { site } = useSite()
  const { groups } = useCategories()
  const policies = Object.keys(POLICIES)
    .filter((name) => name !== 'returns' || site.policies.returns.trim())
    .map((name) => ({ to: `/policies/${name}`, label: POLICIES[name].title }))
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div className="footer__brand">
            <Logo picture={false} />
            <p>Ladies’ suits, ethnic wear and winter fashion in {SHOP.location}.</p>
          </div>
          <div>
            <h2>Shop</h2>
            <ul>
              {groups.map((g) => (
                <li key={g.id}>
                  <Link to={`/shop?group=${g.id}`} viewTransition>{g.title}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>GuruKirpa</h2>
            <ul>
              {[...NAV, { to: '/track', label: 'Track your order' }, ...policies].map((n) => (
                <li key={n.to}>
                  <Link to={n.to} viewTransition>{n.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Talk to us</h2>
            <ul>
              {SHOP.phones.map((p) => (
                <li key={p.tel}>
                  <a href={`tel:${p.tel}`}>{p.display}</a>
                </li>
              ))}
              <li><a href={SHOP.instagram} {...external}>Instagram</a></li>
              <li><a href={SHOP.maps} {...external}>Google Maps</a></li>
              <li><a href={SHOP.review} {...external}>Write a Google review</a></li>
            </ul>
          </div>
        </div>
        <p className="footer__bar">© {new Date().getFullYear()} GuruKirpa Collection</p>
      </div>
    </footer>
  )
}
