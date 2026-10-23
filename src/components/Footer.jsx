import Logo from './Logo.jsx'
import { NAV, SHOP } from '../data.js'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <Logo light />
          <p className="footer__about">
            Beautiful ladies’ suits, elegant ethnic wear and stylish winter fashion in Noorpur.
          </p>
        </div>
        <div>
          <h4>Quick Links</h4>
          <ul>
            {NAV.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`}>{n.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Contact</h4>
          <ul>
            {SHOP.phones.map((p) => (
              <li key={p.tel}>
                <a href={`tel:${p.tel}`}>{p.display}</a>
              </li>
            ))}
            <li>
              <a href={SHOP.instagram} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            </li>
            <li>
              <a href={SHOP.maps} target="_blank" rel="noopener noreferrer">
                Google Maps
              </a>
            </li>
            <li>
              <a href={SHOP.review} target="_blank" rel="noopener noreferrer">
                Write a Google Review
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="footer__bar">
        <div className="container">© {new Date().getFullYear()} GuruKirpa Collection. All rights reserved.</div>
      </div>
    </footer>
  )
}
