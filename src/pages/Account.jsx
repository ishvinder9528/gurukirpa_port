import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { LogOut } from 'lucide-react'
import SignIn from '../components/SignIn.jsx'
import { signOut, userRpc, useUser } from '../lib/auth.js'
import { rememberOrders } from '../lib/cart.js'
import { formatPrice } from '../lib/catalogue.js'
import { messageFor, orderStatus } from '../lib/order.js'
import { usePageMeta } from '../lib/usePageMeta.js'

export default function Account() {
  usePageMeta('Your account', 'Your orders at GuruKirpa Collection.', { noindex: true })
  const { status, user } = useUser()
  return (
    <section className="page">
      <div className="container">
        {status === 'loading' && <p role="status">Loading your account…</p>}
        {status === 'out' && (
          <div className="empty">
            <h1>Your account</h1>
            <p>Sign in to see your orders.</p>
            <SignIn next="/account" />
          </div>
        )}
        {status === 'in' && <Details key={user.id} user={user} />}
      </div>
    </section>
  )
}

const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

function Details({ user }) {
  const [orders, setOrders] = useState(null)
  const [problem, setProblem] = useState(null)

  const load = useCallback(async () => {
    setProblem(null)
    try {
      const found = await userRpc('my_orders', {})
      // Lets the order pages open without asking for the phone number again.
      rememberOrders(found)
      setOrders(found)
    } catch (error) {
      setProblem(messageFor(error.code))
    }
  }, [])
  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="account">
      <div>
        <h1>{user.name ? `Hello, ${user.name.split(' ')[0]}` : 'Your account'}</h1>
        <p className="lead">{user.email}</p>
      </div>
      <button className="btn btn--line" onClick={signOut}>
        <LogOut size={18} aria-hidden="true" /> Sign out
      </button>
      <h2>Your orders</h2>
      {problem && (
        <div className="notice" role="alert">
          <p>{problem}</p>
          <button className="btn btn--line" onClick={load}>Try again</button>
        </div>
      )}
      {!orders && !problem && <p role="status">Loading your orders…</p>}
      {orders?.length === 0 && (
        <div className="notice">
          <p>You haven’t ordered yet.</p>
          <Link className="btn btn--rani" to="/shop" viewTransition>Go to the shop</Link>
        </div>
      )}
      {orders?.length > 0 && (
        <ul className="order-list">
          {orders.map((o) => (
            <li key={o.number}>
              <Link to={`/order/${o.number}`} viewTransition>
                <span>
                  <strong>{o.items.map((i) => i.name).join(', ')}</strong>
                  <small>{o.number}, {day.format(new Date(o.created_at))}</small>
                </span>
                <span>
                  <strong>{formatPrice(o.total)}</strong>
                  <small>{orderStatus(o)}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
