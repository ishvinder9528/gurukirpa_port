import { useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router'
import { loadAllProducts, useLoad } from './client.js'
import { groupOf, ORDER_GROUPS, summary } from './rules.js'
import { formatPrice } from '../lib/catalogue.js'

const when = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export default function OrdersPage() {
  const { data: orders, error, reload } = useOutletContext()
  const { data: products } = useLoad(loadAllProducts)
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState('')

  if (!orders) return error ? <Problem text={error} retry={reload} /> : <p role="status">Loading orders…</p>

  const counts = Object.fromEntries(ORDER_GROUPS.map((g) => [g.id, orders.filter(g.has).length]))
  const firstBusy = ORDER_GROUPS.slice(0, 4).find((g) => counts[g.id])?.id ?? 'check'
  const chosen = params.get('show') ?? firstBusy
  const words = text.trim().toLowerCase()
  const shown = words
    ? orders.filter((o) => `${o.number} ${o.customer_name} ${o.phone} ${o.upi_ref ?? ''}`.toLowerCase().includes(words))
    : orders.filter(ORDER_GROUPS.find((g) => g.id === chosen)?.has ?? (() => false))
  const stats = summary(orders, products ?? [])

  return (
    <>
      <h1>Orders</h1>
      <dl className="stats">
        <div><dt>Orders today</dt><dd>{stats.ordersToday}</dd></div>
        <div><dt>Paid today</dt><dd>{formatPrice(stats.salesToday)}</dd></div>
        <div><dt>Paid, last 30 days</dt><dd>{formatPrice(stats.sales30)}</dd></div>
        <div>
          <dt>Low stock</dt>
          <dd>{products ? <Link to="/admin/products?low=1">{stats.lowStock}</Link> : '…'}</dd>
        </div>
      </dl>
      {error && <Problem text={error} retry={reload} />}

      <label className="choice">
        <span>Find an order</span>
        <input type="search" placeholder="Order number, name or phone" value={text} onChange={(e) => setText(e.target.value)} />
      </label>

      {!words && (
        <div className="filters" role="group" aria-label="Show orders">
          {ORDER_GROUPS.map((g) => (
            <button key={g.id} aria-pressed={g.id === chosen} onClick={() => setParams({ show: g.id }, { replace: true })}>
              {g.label} {counts[g.id] > 0 && <strong>{counts[g.id]}</strong>}
            </button>
          ))}
        </div>
      )}

      {shown.length ? (
        <ul className="rows">
          {shown.map((o) => (
            <li key={o.id}>
              <Link to={`/admin/orders/${o.number}`}>
                <span>
                  <strong>{o.customer_name}</strong>
                  <small>{o.order_items.reduce((n, i) => n + i.quantity, 0)} items, {o.fulfilment === 'pickup' ? 'pickup' : o.city}</small>
                </span>
                <span>
                  <strong>{formatPrice(o.total)}</strong>
                  <small>{words ? groupOf(o)?.label : when.format(new Date(o.created_at))}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="notice">{words ? 'No order matches that.' : 'No orders here.'}</p>
      )}
    </>
  )
}

export function Problem({ text, retry }) {
  return (
    <div className="notice" role="alert">
      <p>{text}</p>
      {retry && <button className="btn btn--line" onClick={retry}>Try again</button>}
    </div>
  )
}
