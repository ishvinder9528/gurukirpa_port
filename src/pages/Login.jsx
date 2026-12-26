import { useEffect, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import SignIn from '../components/SignIn.jsx'
import { finishSignIn, safeNext, useUser } from '../lib/auth.js'
import { usePageMeta } from '../lib/usePageMeta.js'

// Google also sends people back here, with ?code= or ?error=.
export default function Login() {
  usePageMeta('Sign in', 'Sign in to order from GuruKirpa Collection.', { noindex: true })
  const [params] = useSearchParams()
  const { status } = useUser()
  const code = params.get('code')
  const next = safeNext(params.get('next'))
  const [failed, setFailed] = useState(params.has('error'))

  useEffect(() => {
    if (code) finishSignIn(code).catch(() => setFailed(true))
  }, [code])

  if (status === 'in') return <Navigate to={next} replace />
  const working = status === 'loading' || (code && !failed)
  return (
    <section className="page">
      <div className="container empty">
        <h1>{working ? 'Signing you in…' : 'Sign in'}</h1>
        {!working && (
          <>
            <p>Sign in to place an order and see your past orders. You can look around the shop without it.</p>
            <SignIn next={next} failed={failed ? 'LOGIN_FAILED' : null} />
          </>
        )}
      </div>
    </section>
  )
}
