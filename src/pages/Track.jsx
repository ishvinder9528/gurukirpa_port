import { Link, useNavigate } from 'react-router'
import TrackForm from '../components/TrackForm.jsx'
import { rememberOrder, useMyOrders } from '../lib/cart.js'
import { usePageMeta } from '../lib/usePageMeta.js'

export default function Track() {
  usePageMeta('Track your order', 'Check the status of your GuruKirpa Collection order.')
  const navigate = useNavigate()
  const orders = useMyOrders()

  return (
    <section className="page">
      <div className="container">
        <h1>Track your order</h1>
        <div className="checkout-body">
          <TrackForm
            onFound={(order, phone) => {
              rememberOrder(order.number, phone)
              navigate(`/order/${order.number}`)
            }}
          />
          {orders.length > 0 && (
            <>
              <h2 className="more-title">Orders on this device</h2>
              <ul className="my-orders">
                {orders.map((o) => (
                  <li key={o.number}><Link to={`/order/${o.number}`} viewTransition>{o.number}</Link></li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
