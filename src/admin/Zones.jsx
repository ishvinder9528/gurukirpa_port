import { useState } from 'react'
import { Plus } from 'lucide-react'
import Field from '../components/Field.jsx'
import { db, explain, run } from './client.js'
import { readPincodes } from './rules.js'
import { formatPrice } from '../lib/catalogue.js'
import { STATES } from '../lib/order.js'

const kindOf = (z) => (z.is_default ? 'rest' : z.pincode_prefixes.length ? 'pins' : 'states')
const covers = (z) => ({ rest: 'Everywhere not listed here', pins: `PIN codes starting ${z.pincode_prefixes.join(', ')}`, states: z.states.join(', ') })[kindOf(z)]

export default function Zones({ zones, onSaved }) {
  const [editing, setEditing] = useState(null)
  const done = async () => {
    setEditing(null)
    await onSaved()
  }
  return (
    <section className="card">
      <h2>Delivery charges</h2>
      <p>PIN codes are checked first, then states, then the rest of India.</p>
      {zones.length > 0 && !zones.some((z) => z.is_default) && (
        <p className="hint">There is no “rest of India” charge, so customers in other places can’t order delivery.</p>
      )}
      <ul className="rows">
        {zones.map((z) => (
          <li key={z.id}>
            <button onClick={() => setEditing(z)}>
              <span><strong>{z.name}</strong><small>{covers(z)}</small></span>
              <span><strong>{z.charge === 0 ? 'Free' : formatPrice(z.charge)}</strong></span>
            </button>
          </li>
        ))}
      </ul>
      {editing ? (
        <ZoneForm key={editing.id ?? 'new'} zone={editing} hasRest={zones.some((z) => z.is_default && z.id !== editing.id)} onDone={done} onClose={() => setEditing(null)} />
      ) : (
        <button className="btn btn--line" onClick={() => setEditing({})}><Plus size={18} aria-hidden="true" /> Add a delivery charge</button>
      )}
    </section>
  )
}

function ZoneForm({ zone, hasRest, onDone, onClose }) {
  const [id] = useState(zone.id ?? crypto.randomUUID())
  const [name, setName] = useState(zone.name ?? '')
  const [charge, setCharge] = useState(zone.charge ?? '')
  const [kind, setKind] = useState(zone.id ? kindOf(zone) : 'states')
  const [states, setStates] = useState(zone.states ?? [])
  const [pins, setPins] = useState((zone.pincode_prefixes ?? []).join(', '))
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(false)

  const work = async (query) => {
    setBusy(true)
    setProblem(null)
    try {
      await run(query)
      await onDone()
    } catch (error) {
      setProblem(error.code === '23505' ? 'There is already a “rest of India” charge. Edit that one instead.' : explain(error))
      setBusy(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    const { list, bad } = readPincodes(pins)
    const found = {}
    if (!name.trim()) found.name = 'Give it a name, such as Noorpur'
    if (!/^\d+$/.test(String(charge).trim())) found.charge = 'Enter whole rupees. Use 0 for free.'
    if (kind === 'states' && !states.length) found.states = 'Tick at least one state'
    if (kind === 'pins' && (bad.length || !list.length)) found.pins = bad.length ? `These aren’t PIN codes: ${bad.join(', ')}` : 'Enter at least one PIN code'
    setErrors(found)
    if (Object.keys(found).length) return
    work(
      db.from('delivery_zones').upsert({
        id,
        name: name.trim(),
        charge: Number(charge),
        is_default: kind === 'rest',
        states: kind === 'states' ? states : [],
        pincode_prefixes: kind === 'pins' ? list : [],
      }),
    )
  }

  return (
    <form className="zone-form" onSubmit={submit} noValidate>
      <h3>{zone.id ? `Edit ${zone.name}` : 'New delivery charge'}</h3>
      <div className="field-pair">
        <Field label="Charge (₹)" inputMode="numeric" value={charge} error={errors.charge} onChange={(e) => setCharge(e.target.value)} />
        <Field label="Name" maxLength={60} value={name} error={errors.name} onChange={(e) => setName(e.target.value)} />
      </div>
      <fieldset className="options">
        <legend>Where?</legend>
        {[['pins', 'PIN codes'], ['states', 'States'], ['rest', 'Rest of India']]
          .filter(([k]) => k !== 'rest' || !hasRest)
          .map(([k, label]) => (
            <label key={k}>
              <input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} />
              <span>{label}</span>
            </label>
          ))}
      </fieldset>
      {kind === 'pins' && (
        <Field label="PIN codes" hint="Whole PIN codes, or just the first digits to cover a wider area. Separate with commas." inputMode="text" value={pins} error={errors.pins} onChange={(e) => setPins(e.target.value)} />
      )}
      {kind === 'states' && (
        <fieldset className="states">
          <legend>States</legend>
          {STATES.map((s) => (
            <label key={s} className="tick">
              <input type="checkbox" checked={states.includes(s)} onChange={(e) => setStates(e.target.checked ? [...states, s] : states.filter((x) => x !== s))} /> {s}
            </label>
          ))}
        </fieldset>
      )}
      {errors.states && <p className="field__error">{errors.states}</p>}
      {problem && <p className="field__error" role="alert">{problem}</p>}
      <div className="actions">
        <button className="btn btn--rani" disabled={busy}>{busy ? 'Saving…' : 'Save charge'}</button>
        <button type="button" className="btn btn--line" onClick={onClose}>Close</button>
        {zone.id && (
          <button type="button" className="link-btn" disabled={busy} onClick={() => window.confirm(`Delete the ${zone.name} charge?`) && work(db.from('delivery_zones').delete().eq('id', zone.id))}>
            Delete
          </button>
        )}
      </div>
    </form>
  )
}
