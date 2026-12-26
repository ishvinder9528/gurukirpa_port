import { useState } from 'react'
import Field from './Field.jsx'
import { rpc } from '../lib/api.js'
import { cleanPhone, messageFor } from '../lib/order.js'

export default function TrackForm({ number: given = '', onFound }) {
  const [number, setNumber] = useState(given)
  const [phone, setPhone] = useState('')
  const [problem, setProblem] = useState(null)
  const [sending, setSending] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (sending) return
    const mobile = cleanPhone(phone)
    if (!number.trim() || !mobile) return setProblem('Enter the order number and the 10-digit mobile number you ordered with.')
    setSending(true)
    setProblem(null)
    try {
      const order = await rpc('track_order', { p_number: number.trim(), p_phone: mobile })
      if (order) return onFound(order, mobile)
      setProblem('No order matches that number and mobile number. Check both and try again.')
    } catch (error) {
      setProblem(messageFor(error.code))
    }
    setSending(false)
  }

  return (
    <form className="track" onSubmit={submit} noValidate>
      <Field label="Order number" hint="It starts with GK" autoComplete="off" autoCapitalize="characters" maxLength={20} value={number} onChange={(e) => setNumber(e.target.value)} />
      <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} />
      <button className="btn btn--rani" disabled={sending}>{sending ? 'Looking…' : 'Find my order'}</button>
      {problem && <p className="field__error" role="alert">{problem}</p>}
    </form>
  )
}
