import { useState } from 'react'
import { Download } from 'lucide-react'
import Field from '../components/Field.jsx'
import Zones from './Zones.jsx'
import { Problem } from './OrdersPage.jsx'
import { db, explain, loadEverything, loadOrders, run, useLoad } from './client.js'
import { ordersCsv } from './rules.js'

const load = async () => {
  const [settings, zones] = await Promise.all([
    run(db.from('settings').select('*').single()),
    run(db.from('delivery_zones').select('*').order('charge')),
  ])
  return { settings, zones }
}

export default function SettingsPage() {
  const { data, error, reload } = useLoad(load)
  if (!data) return error ? <Problem text={error} retry={reload} /> : <p role="status">Loading settings…</p>
  const missing = [!data.settings.upi_id && 'your UPI ID', !data.zones.length && 'a delivery charge'].filter(Boolean)
  return (
    <>
      <h1>Settings</h1>
      {error && <Problem text={error} retry={reload} />}
      <p className={`notice ${missing.length ? '' : 'notice--good'}`} role="status">
        {missing.length ? `Online ordering isn’t fully open. Add ${missing.join(' and ')} below.` : 'Online ordering is open.'}
      </p>
      <PaymentForm settings={data.settings} onSaved={reload} />
      <Zones zones={data.zones} onSaved={reload} />
      <Backup />
    </>
  )
}

function PaymentForm({ settings, onSaved }) {
  const [form, setForm] = useState({
    upi_id: settings.upi_id ?? '',
    upi_name: settings.upi_name,
    free_delivery_above: settings.free_delivery_above ?? '',
    hold_hours: settings.hold_hours,
    pickup_enabled: settings.pickup_enabled,
  })
  const [errors, setErrors] = useState({})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const field = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (e) => {
      setForm({ ...form, [name]: e.target.value })
      setNote(null)
    },
  })

  const submit = async (e) => {
    e.preventDefault()
    const upi = form.upi_id.trim()
    const free = String(form.free_delivery_above).trim()
    const hours = Number(form.hold_hours)
    const found = {}
    if (upi && !/^[A-Za-z0-9._-]+@[A-Za-z0-9.-]+$/.test(upi)) found.upi_id = 'A UPI ID looks like name@okaxis'
    if (!form.upi_name.trim()) found.upi_name = 'Enter the name customers will see'
    if (free && !(/^\d+$/.test(free) && +free > 0)) found.free_delivery_above = 'Enter whole rupees, or leave it empty'
    if (!Number.isInteger(hours) || hours < 1 || hours > 168) found.hold_hours = 'Enter 1 to 168 hours'
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      await run(
        db.from('settings').update({
          upi_id: upi || null,
          upi_name: form.upi_name.trim(),
          free_delivery_above: free ? +free : null,
          hold_hours: hours,
          pickup_enabled: form.pickup_enabled,
        }).eq('id', true).select().single(),
      )
      setNote({ good: true, text: 'Saved.' })
      await onSaved()
    } catch (error) {
      setNote({ text: explain(error) })
    }
    setBusy(false)
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>Payment and orders</h2>
      <Field label="UPI ID" hint="Customers pay to this. Check every letter." autoCapitalize="none" autoComplete="off" spellCheck={false} {...field('upi_id')} />
      <Field label="Name shown in UPI apps" maxLength={60} {...field('upi_name')} />
      <Field label="Free delivery above (₹)" hint="Leave empty for no free delivery" inputMode="numeric" {...field('free_delivery_above')} />
      <Field label="Hours to hold an unpaid order" inputMode="numeric" {...field('hold_hours')} />
      <label className="tick">
        <input type="checkbox" checked={form.pickup_enabled} onChange={(e) => setForm({ ...form, pickup_enabled: e.target.checked })} /> Customers can collect from the shop
      </label>
      <div className="actions">
        <button className="btn btn--rani" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        {note && <p role="status" className={note.good ? 'good' : 'field__error'}>{note.text}</p>}
      </div>
    </form>
  )
}

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function Backup() {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(null)
  const day = new Date().toLocaleDateString('en-CA')
  const make = async (action) => {
    setBusy(true)
    setProblem(null)
    try {
      await action()
    } catch (error) {
      setProblem(explain(error))
    }
    setBusy(false)
  }
  return (
    <section className="card">
      <h2>Backup</h2>
      <p>The free database keeps no backups, so download one every week. It holds customers’ phone numbers and addresses: keep it private. Photos aren’t included.</p>
      <div className="actions">
        <button className="btn btn--ink" disabled={busy} onClick={() => make(async () => download(`gurukirpa-backup-${day}.json`, JSON.stringify(await loadEverything(), null, 1), 'application/json'))}>
          <Download size={18} aria-hidden="true" /> {busy ? 'Preparing…' : 'Download backup'}
        </button>
        <button className="btn btn--line" disabled={busy} onClick={() => make(async () => download(`gurukirpa-orders-${day}.csv`, ordersCsv(await loadOrders()), 'text/csv'))}>
          Latest orders for Excel
        </button>
      </div>
      {problem && <p className="field__error" role="alert">{problem}</p>}
    </section>
  )
}
