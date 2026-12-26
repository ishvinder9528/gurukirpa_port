import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { IndianRupee, Store, Truck } from 'lucide-react'
import { SHOP } from '../data.js'
import { getSettings } from '../lib/api.js'
import { formatPrice } from '../lib/catalogue.js'

// How delivery, pickup and payment work, from the owner's settings.
export default function BuyingFacts() {
  const [settings, setSettings] = useState(null)
  useEffect(() => {
    let current = true
    getSettings().then((s) => current && setSettings(s), () => {})
    return () => { current = false }
  }, [])
  return (
    <ul className="buying">
      <li>
        <Truck size={20} aria-hidden="true" />
        <span>
          {settings?.free_delivery_above ? `Free delivery on orders of ${formatPrice(settings.free_delivery_above)} or more. ` : ''}
          <Link to="/policies/delivery">See delivery charges</Link>
        </span>
      </li>
      {settings?.pickup_enabled && <li><Store size={20} aria-hidden="true" /> Or collect it from our shop in {SHOP.location}</li>}
      <li><IndianRupee size={20} aria-hidden="true" /> Pay by UPI when you order</li>
    </ul>
  )
}
