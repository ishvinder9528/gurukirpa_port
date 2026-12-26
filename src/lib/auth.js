import { useSyncExternalStore } from 'react'
import { rpc } from './api.js'
import { forgetOrders } from './cart.js'
import { SUPABASE_KEY, SUPABASE_URL } from './supabaseConfig.js'

// Customer login with Google. Visitors who never sign in don't download the login code.
const SESSION = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`
const client = () => import('./supabase.js').then((m) => m.db)

const hasSession = () => {
  try {
    return localStorage.getItem(SESSION) != null
  } catch {
    return false
  }
}

let state = { status: 'out', user: null }
let watching = null
const listeners = new Set()
const update = (next) => {
  state = next
  listeners.forEach((listener) => listener())
}

const toUser = ({ id, email, user_metadata: about = {} }) => ({ id, email, name: about.full_name ?? about.name ?? '' })

function watch() {
  watching ??= client()
    .then((db) => {
      db.auth.onAuthStateChange((_event, session) =>
        update(session ? { status: 'in', user: toUser(session.user) } : { status: 'out', user: null }),
      )
    })
    .catch(() => {
      watching = null
      update({ status: 'out', user: null })
    })
  return watching
}

if (hasSession()) {
  state = { status: 'loading', user: null }
  watch()
}
// Signed in from another tab.
window.addEventListener('storage', (e) => e.key === SESSION && e.newValue && watch())

export const useUser = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
  )

// Only addresses on this site, so a crafted link can't send people elsewhere after signing in.
export const safeNext = (next) => (/^\/(?![/\\])[\w\-/?=&#]*$/.test(next ?? '') ? next : '/account')

const problem = (code) => Object.assign(new Error(code), { code })

export async function signInWithGoogle(next) {
  // Without this check, a switched-off Google login would leave the customer on a page of code.
  let settings
  try {
    settings = await (await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })).json()
  } catch {
    throw problem('NETWORK')
  }
  if (!settings.external?.google) throw problem('LOGIN_NOT_READY')
  const db = await client().catch(() => {
    throw problem('NETWORK')
  })
  const { error } = await db.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/login?next=${encodeURIComponent(safeNext(next))}`,
      queryParams: { prompt: 'select_account' },
    },
  })
  if (error) throw problem('LOGIN_FAILED')
}

// Google sends the customer back with a code that works once, so it must not be used twice.
let finishing = null
export function finishSignIn(code) {
  finishing ??= (async () => {
    const db = await client()
    const { error } = await db.auth.exchangeCodeForSession(code)
    if (error) throw problem('LOGIN_FAILED')
    await watch()
  })()
  return finishing
}

// The login ran out. Keeps the checkout form, so nothing has to be typed again.
export const endLogin = async () => (await client()).auth.signOut({ scope: 'local' })

export async function signOut() {
  const db = await client()
  await db.auth.signOut({ scope: 'local' })
  // On a shared phone, the next person shouldn't see this person's orders or address.
  forgetOrders()
  sessionStorage.removeItem('gurukirpa-checkout')
}

export async function userRpc(name, args) {
  const db = await client().catch(() => {
    throw problem('NETWORK')
  })
  const { data } = await db.auth.getSession()
  if (!data.session) throw problem('LOGIN_REQUIRED')
  return rpc(name, args, data.session.access_token)
}

// Google refuses to sign people in inside the browsers built into these apps.
export const inAppBrowser = () => /Instagram|FBAN|FBAV|FB_IAB|; wv\)/.test(navigator.userAgent)
