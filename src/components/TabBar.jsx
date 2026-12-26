import { NavLink } from 'react-router'
import { Heart, House, MessageCircle, Store, User } from 'lucide-react'
import { WHATSAPP } from '../data.js'
import { useUser } from '../lib/auth.js'
import { useWishlist } from '../lib/wishlist.js'

// Phones only: the main places, within reach of the thumb.
export default function TabBar() {
  const saved = useWishlist().length
  const signedOut = useUser().status === 'out'
  return (
    <nav className="tabs" aria-label="Shortcuts">
      <NavLink to="/" end viewTransition><House size={22} aria-hidden="true" />Home</NavLink>
      <NavLink to="/shop" viewTransition><Store size={22} aria-hidden="true" />Shop</NavLink>
      <a href={WHATSAPP} target="_blank" rel="noopener noreferrer"><MessageCircle size={22} aria-hidden="true" />WhatsApp</a>
      <NavLink to="/wishlist" viewTransition>
        <Heart size={22} aria-hidden="true" />Wishlist
        {saved > 0 && <span className="nav__count"><span className="visually-hidden">, saved: </span>{saved}</span>}
      </NavLink>
      <NavLink to={signedOut ? '/login' : '/account'} viewTransition><User size={22} aria-hidden="true" />{signedOut ? 'Sign in' : 'Account'}</NavLink>
    </nav>
  )
}
