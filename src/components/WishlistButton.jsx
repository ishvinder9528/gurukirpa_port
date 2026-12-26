import { Heart } from 'lucide-react'
import { toggleWishlist, useWishlist } from '../lib/wishlist.js'

export default function WishlistButton({ product, className = '' }) {
  const saved = useWishlist().includes(product.id)
  return (
    <button
      type="button"
      className={`heart ${className}`}
      aria-pressed={saved}
      aria-label={`Save ${product.name} to wishlist`}
      onClick={() => toggleWishlist(product.id)}
    >
      <Heart size={20} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  )
}
