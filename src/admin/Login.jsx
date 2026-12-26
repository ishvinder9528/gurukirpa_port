import { useState } from 'react'
import Field from '../components/Field.jsx'
import { db, explain, run } from './client.js'

export default function Login() {
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setProblem(null)
    try {
      await run(db.auth.signInWithPassword({ email: form.get('email').trim(), password: form.get('password') }))
    } catch (error) {
      setProblem(explain(error))
      setBusy(false)
    }
  }

  return (
    <main className="admin-wait">
      <h1>Shop admin</h1>
      <form className="track" onSubmit={submit}>
        <Field label="Email" name="email" type="email" autoComplete="username" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <button className="btn btn--rani" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {problem && <p className="field__error" role="alert">{problem}</p>}
      </form>
    </main>
  )
}
