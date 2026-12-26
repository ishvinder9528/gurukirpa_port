import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import NotFound from './NotFound.jsx'
import { waLink } from '../data.js'
import { get, getSettings } from '../lib/api.js'
import { formatPrice } from '../lib/catalogue.js'
import { POLICIES, toBlocks } from '../lib/policies.js'
import { useSite } from '../lib/site.js'
import { policyText } from '../lib/pageText.js'
import { usePageMeta } from '../lib/usePageMeta.js'

export default function Policy() {
  const { page } = useParams()
  return Object.hasOwn(POLICIES, page) ? <PolicyView key={page} page={page} /> : <NotFound />
}

function PolicyView({ page }) {
  const { site, ready } = useSite()
  const { title } = POLICIES[page]
  const blocks = toBlocks(site.policies[page] || POLICIES[page].text || '')
  const missing = ready && page !== 'delivery' && !blocks.length
  usePageMeta(...policyText(title), { noindex: missing })

  return (
    <section className="page">
      <div className="container policy">
        <h1>{title}</h1>
        {page === 'delivery' && <Charges />}
        {blocks.map((b, i) => (b.heading ? <h2 key={i}>{b.heading}</h2> : <p key={i}>{b.text}</p>))}
        {missing && <p>Please ask us about this before you order.</p>}
        <p>
          Questions? <a href={waLink(`Hello GuruKirpa Collection, I have a question about ${title.toLowerCase()}.`)} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a> or see{' '}
          <Link to="/contact" viewTransition>Contact</Link>.
        </p>
      </div>
    </section>
  )
}

const areaOf = (z) => (z.is_default ? 'Rest of India' : z.pincode_prefixes.length ? `${z.name} (PIN codes starting ${z.pincode_prefixes.join(', ')})` : z.states.join(', '))

function Charges() {
  const [data, setData] = useState(null)
  useEffect(() => {
    let open = true
    Promise.all([get('delivery_zones?select=name,charge,pincode_prefixes,states,is_default&order=is_default,charge'), getSettings()])
      .then(([zones, settings]) => open && setData({ zones, settings }))
      .catch(() => {})
    return () => {
      open = false
    }
  }, [])
  if (!data) return null
  const { zones, settings } = data
  return (
    <>
      {zones.length > 0 && (
        <table>
          <caption className="visually-hidden">Delivery charges</caption>
          <thead><tr><th scope="col">Where</th><th scope="col">Charge</th></tr></thead>
          <tbody>
            {zones.map((z) => (
              <tr key={z.name + z.charge}><td>{areaOf(z)}</td><td>{z.charge === 0 ? 'Free' : formatPrice(z.charge)}</td></tr>
            ))}
          </tbody>
        </table>
      )}
      {settings?.free_delivery_above && <p>Delivery is free on orders of {formatPrice(settings.free_delivery_above)} or more.</p>}
      {settings?.pickup_enabled && <p>You can also collect your order from the shop in Noorpur, with no delivery charge.</p>}
      <p>The exact charge for your PIN code is shown at checkout, before you order.</p>
    </>
  )
}
