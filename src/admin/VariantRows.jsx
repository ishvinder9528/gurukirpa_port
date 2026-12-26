import { Plus, Trash2 } from 'lucide-react'

export const newVariant = (like) => ({ id: crypto.randomUUID(), size: '', colour: like?.colour ?? '', stock: '' })

export default function VariantRows({ variants, error, onChange }) {
  const edit = (id, name, value) => onChange((rows) => rows.map((v) => (v.id === id ? { ...v, [name]: value } : v)))
  return (
    <fieldset className="variants">
      <legend>Sizes, colours and stock</legend>
      <p className="hint">One row for each size and colour. Leave size or colour empty if it has none.</p>
      {variants.map((v, i) => (
        <div key={v.id} className="variants__row">
          <label>
            <span>Size</span>
            <input value={v.size} maxLength={20} placeholder="M" list="sizes" aria-label={`Size, row ${i + 1}`} onChange={(e) => edit(v.id, 'size', e.target.value)} />
          </label>
          <label>
            <span>Colour</span>
            <input value={v.colour} maxLength={30} placeholder="Red" aria-label={`Colour, row ${i + 1}`} onChange={(e) => edit(v.id, 'colour', e.target.value)} />
          </label>
          <label>
            <span>Stock</span>
            <input value={v.stock} inputMode="numeric" maxLength={5} aria-label={`Stock, row ${i + 1}`} onChange={(e) => edit(v.id, 'stock', e.target.value)} />
          </label>
          <button type="button" className="nav__icon" aria-label={`Remove row ${i + 1}`} onClick={() => onChange((rows) => rows.filter((x) => x.id !== v.id))}>
            <Trash2 size={20} />
          </button>
        </div>
      ))}
      <datalist id="sizes">
        {['S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size'].map((s) => <option key={s} value={s} />)}
      </datalist>
      {error && <p className="field__error">{error}</p>}
      <button type="button" className="btn btn--line" onClick={() => onChange((rows) => [...rows, newVariant(rows.at(-1))])}>
        <Plus size={18} aria-hidden="true" /> Add a size or colour
      </button>
    </fieldset>
  )
}
