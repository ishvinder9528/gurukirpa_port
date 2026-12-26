import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { Bell, BellOff, LayoutTemplate, LogOut, PackageCheck, Settings, Shirt, Store } from 'lucide-react'
import Login from './Login.jsx'
import { db, loadOrders, loadWaiting, run, useLoad } from './client.js'
import { usePageMeta } from '../lib/usePageMeta.js'
import './admin.css'

export default function AdminLayout() {
  usePageMeta('Admin', 'Shop admin', { noindex: true })
  const [user, setUser] = useState(undefined)
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_event, session) => setUser(session?.user?.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  if (user === undefined) return <p className="admin-wait" role="status">Loading…</p>
  if (user === null) return <Login />
  return <Gate key={user} />
}

const checkAdmin = () => run(db.rpc('is_admin'))

function Gate() {
  const { data: allowed, error, reload } = useLoad(checkAdmin)
  if (allowed) return <Shell />
  return (
    <main className="admin-wait">
      {error ? (
        <>
          <p role="alert">{error}</p>
          <button className="btn btn--line" onClick={reload}>Try again</button>
        </>
      ) : allowed === false ? (
        <>
          <h1>This login isn’t an admin</h1>
          <p>Add it in the Supabase SQL Editor, then try again:</p>
          <code>insert into public.admins select id from auth.users where email = 'YOUR-EMAIL';</code>
          <button className="btn btn--rani" onClick={reload}>Try again</button>
        </>
      ) : (
        <p role="status">Loading…</p>
      )}
      {(error || allowed === false) && <button className="link-btn" onClick={() => db.auth.signOut()}>Sign out</button>}
    </main>
  )
}

const PAGES = [
  { to: '/admin', label: 'Orders', Icon: PackageCheck },
  { to: '/admin/products', label: 'Products', Icon: Shirt },
  { to: '/admin/website', label: 'Website', Icon: LayoutTemplate },
  { to: '/admin/settings', label: 'Settings', Icon: Settings },
]

const CHECK_EVERY = 30_000
const keyOf = (order) => `${order.number}:${order.payment_status}`
const keysOf = (orders) => orders.map(keyOf).sort().join()

// Two short notes, made in the browser so there is no sound file to load.
function chime(audio) {
  ;[660, 880].forEach((pitch, i) => {
    const note = audio.createOscillator()
    const volume = audio.createGain()
    const start = audio.currentTime + i * 0.18
    note.frequency.value = pitch
    volume.gain.setValueAtTime(0.25, start)
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.35)
    note.connect(volume).connect(audio.destination)
    note.start(start)
    note.stop(start + 0.35)
  })
}

function Shell() {
  const orders = useLoad(loadOrders)
  const { pathname } = useLocation()
  const audio = useRef(null)
  const known = useRef(null)
  const [sound, setSound] = useState(false)
  const [news, setNews] = useState('')
  const { reload, data } = orders

  useEffect(() => {
    const check = async () => {
      // A failed check is tried again 30 seconds later.
      const waiting = await loadWaiting().catch(() => null)
      if (waiting && known.current && keysOf(waiting) !== [...known.current].sort().join()) reload()
    }
    const timer = setInterval(check, CHECK_EVERY)
    const onShow = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onShow)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onShow)
    }
  }, [reload])

  // A new order, or a customer saying they've paid, is news.
  useEffect(() => {
    if (!data) return
    const keys = new Set(data.filter((o) => o.status === 'pending_payment').slice(0, 100).map(keyOf))
    if (known.current) {
      const fresh = [...keys].filter((k) => !known.current.has(k))
      if (fresh.length) {
        const [number, payment] = fresh[0].split(':')
        setNews(fresh.length > 1 ? `${fresh.length} order updates` : payment === 'submitted' ? `${number} says they’ve paid` : `New order ${number}`)
        if (audio.current) chime(audio.current)
      }
    }
    known.current = keys
  }, [data])

  const toggleSound = async () => {
    if (sound) {
      audio.current?.close()
      audio.current = null
    } else {
      audio.current = new AudioContext()
      await audio.current.resume()
      chime(audio.current)
    }
    setSound(!sound)
  }
  useEffect(() => () => void audio.current?.close(), [])

  const signOut = useCallback(() => db.auth.signOut({ scope: 'local' }), [])

  return (
    <div className="admin">
      <header className="admin-head">
        <Link to="/admin" className="admin-head__name">GuruKirpa</Link>
        <div className="admin-head__tools">
          <button className="nav__icon" aria-pressed={sound} aria-label="Order sound" title="Order sound: plays when an order comes in" onClick={toggleSound}>
            {sound ? <Bell size={20} /> : <BellOff size={20} />} <span>Order sound</span>
          </button>
          <a className="nav__icon" href="/" target="_blank" aria-label="View shop" title="View shop">
            <Store size={20} /> <span>View shop</span>
          </a>
          <button className="nav__icon" aria-label="Sign out" title="Sign out" onClick={signOut}>
            <LogOut size={20} /> <span>Sign out</span>
          </button>
        </div>
      </header>
      <nav className="admin-nav" aria-label="Admin">
        {PAGES.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end={to === '/admin'} className={({ isActive }) => (isActive || (to === '/admin' && pathname.startsWith('/admin/orders')) ? 'active' : undefined)}>
            <Icon size={20} aria-hidden="true" /> {label}
          </NavLink>
        ))}
      </nav>
      <div role="status">
        {news && (
          <p className="admin-news">
            {news} <button className="link-btn" onClick={() => setNews('')}>OK</button>
          </p>
        )}
      </div>
      <main className="admin-main">
        <Outlet context={orders} />
      </main>
      <ScrollRestoration />
    </div>
  )
}
