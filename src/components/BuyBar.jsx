import { useEffect, useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import Price from './Price.jsx'

// Phones only: keeps the price and "Add to cart" on screen while the main button is out of view.
export default function BuyBar({ product, button, onAdd, disabled }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!button.current) return
    const watcher = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting))
    watcher.observe(button.current)
    return () => watcher.disconnect()
  }, [button])
  return (
    <div className={`buy-bar ${show ? 'is-shown' : ''}`}>
      <Price product={product} />
      <button className="btn btn--rani" onClick={onAdd} disabled={disabled}>
        <ShoppingBag size={18} aria-hidden="true" /> Add to cart
      </button>
    </div>
  )
}
