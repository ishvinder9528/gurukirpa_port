import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router'
import { Heart, Menu, MessageCircle, Search, ShoppingBag, User, X } from 'lucide-react'
import Logo from './Logo.jsx'
import { NAV, waLink } from '../data.js'
import { useUser } from '../lib/auth.js'
import { showCart, useCart } from '../lib/cart.js'
import { useWishlist } from '../lib/wishlist.js'

const WHATSAPP = waLink('Hello GuruKirpa Collection, I would like to enquire.')

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const toggle = useRef(null)
  const close = () => setOpen(false)
  const saved = useWishlist().length
  const account = useUser().status === 'out' ? { to: '/login', label: 'Sign in' } : { to: '/account', label: 'Your account' }
  const inCart = useCart().reduce((sum, line) => sum + line.quantity, 0)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    document.documentElement.classList.add('menu-open')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.documentElement.classList.remove('menu-open')
    }
  }, [open])

  return (
    <header className="nav">
      <div className="container nav__inner">
        <Link to="/" viewTransition aria-label="GuruKirpa Collection home" onClick={close}>
          <Logo />
        </Link>

        <nav id="menu" className={`nav__links ${open ? 'is-open' : ''}`} aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} viewTransition onClick={close}>
              {n.label}
            </NavLink>
          ))}
          <NavLink className="nav__menu-only" to={account.to} viewTransition onClick={close}>
            {account.label}
          </NavLink>
          <NavLink className="nav__menu-only" to="/wishlist" viewTransition onClick={close}>
            Wishlist
          </NavLink>
          <NavLink className="nav__menu-only" to="/track" viewTransition onClick={close}>
            Track your order
          </NavLink>
          <a className="btn btn--whatsapp nav__wa-mobile" href={WHATSAPP} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={18} aria-hidden="true" /> WhatsApp us
          </a>
        </nav>

        <div className="nav__tools">
          <Link className="nav__icon" to="/shop#search" aria-label="Search the shop" onClick={close}>
            <Search size={22} aria-hidden="true" />
          </Link>
          <Link
            className="nav__icon nav__wishlist"
            to="/wishlist"
            viewTransition
            aria-label={saved ? `Wishlist, ${saved} saved` : 'Wishlist'}
            onClick={close}
          >
            <Heart size={22} aria-hidden="true" />
            {saved > 0 && <span className="nav__count">{saved}</span>}
          </Link>
          <Link className="nav__icon nav__wishlist" to={account.to} viewTransition aria-label={account.label} onClick={close}>
            <User size={22} aria-hidden="true" />
          </Link>
          <button
            className="nav__icon"
            aria-label={inCart ? `Cart, ${inCart} ${inCart === 1 ? 'item' : 'items'}` : 'Cart'}
            onClick={() => {
              close()
              showCart(true)
            }}
          >
            <ShoppingBag size={22} aria-hidden="true" />
            {inCart > 0 && <span className="nav__count">{inCart}</span>}
          </button>
          <a className="btn btn--whatsapp nav__wa" href={WHATSAPP} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={18} aria-hidden="true" /> WhatsApp
        </a>

        <button
          ref={toggle}
          className="nav__toggle"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
        </div>
      </div>
    </header>
  )
}
