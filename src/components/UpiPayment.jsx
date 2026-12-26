import { useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { encode } from 'uqr'
import Field from './Field.jsx'
import { rpc } from '../lib/api.js'
import { formatPrice } from '../lib/catalogue.js'
import { messageFor, upiLink } from '../lib/order.js'

function QrCode({ text }) {
  const { size, path } = useMemo(() => {
    const { size, data } = encode(text, { ecc: 'M', border: 2 })
    return { size, path: data.map((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('') }
  }, [text])
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="QR code to pay with any UPI app" shapeRendering="crispEdges">
      <path d={path} />
    </svg>
  )
}

export default function UpiPayment({ order, phone, onPaid }) {
  const [reference, setReference] = useState('')
  const [problem, setProblem] = useState(null)
  const [sending, setSending] = useState(false)
  const [copied, setCopied] = useState(false)
  const link = upiLink(order)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.upi_id)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (sending) return
    if (!/^\d{12}$/.test(reference.replace(/\s/g, ''))) return setProblem('BAD_REFERENCE')
    setSending(true)
    setProblem(null)
    try {
      const paid = await rpc('submit_payment', { p_number: order.number, p_phone: phone, p_upi_ref: reference })
      onPaid(paid)
    } catch (error) {
      setProblem(error.code)
      setSending(false)
    }
  }

  return (
    <div className="pay">
      <div className="pay__how">
        <h2>1. Pay {formatPrice(order.total)} by UPI</h2>
        <a className="btn btn--rani pay__app" href={link}>Open my UPI app</a>
        <p className="hint pay__app">If your app doesn’t open or refuses, copy the UPI ID and pay {formatPrice(order.total)} from the app.</p>
        <p>Scan this with any UPI app, or pay to the UPI ID below.</p>
        <QrCode text={link} />
        <p className="pay__id">
          <strong>{order.upi_id}</strong>
          <button className="link-btn" onClick={copy}>
            <Copy size={16} aria-hidden="true" /> Copy
          </button>
          <span role="status" className="hint">{copied && 'Copied'}</span>
        </p>
      </div>
      <form className="pay__reference" onSubmit={submit} noValidate>
        <h2>2. Tell us you’ve paid</h2>
        <Field
          label="UPI reference number"
          hint="12 digits, shown in your payment app after paying. It may be called UTR or UPI transaction ID."
          inputMode="numeric"
          autoComplete="off"
          maxLength={20}
          value={reference}
          error={problem && messageFor(problem)}
          onChange={(e) => setReference(e.target.value)}
        />
        <button className="btn btn--ink" disabled={sending}>{sending ? 'Sending…' : 'I’ve paid'}</button>
      </form>
    </div>
  )
}
