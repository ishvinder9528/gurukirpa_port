import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import Field from '../components/Field.jsx'
import PhotoField from './PhotoField.jsx'
import { MoveButtons, move } from './MoveButtons.jsx'
import { GROUPS, originalPhoto } from '../lib/categoryList.js'

export default function CategoriesTab({ categories, onChange, setShow }) {
  const [open, setOpen] = useState(null)
  const edit = (key, change) => onChange((list) => list.map((c) => (c.key === key ? { ...c, ...change } : c)))

  const add = () => {
    const key = crypto.randomUUID()
    onChange((list) => [...list, { key, slug: null, name: '', group_title: GROUPS[0].title, description: '', tag: '', image_path: null, visible: true, products: 0 }])
    setOpen(key)
  }

  return (
    <section className="card">
      <h2>Categories</h2>
      <p className="hint">This is the order customers see. Hiding a category also hides its products.</p>
      <ul className="manage">
        {categories.map((c, i) => {
          const name = c.name.trim() || 'New category'
          return (
            <li key={c.key} className={c.visible ? undefined : 'is-off'} onFocus={() => setShow({ id: 'categories', category: c.slug ?? c.key })}>
              <div className="manage__row">
                <MoveButtons name={name} index={i} count={categories.length} onMove={(by) => onChange((list) => move(list, i, by))} />
                <button type="button" className="manage__name" aria-expanded={open === c.key} onClick={() => setOpen(open === c.key ? null : c.key)}>
                  <strong>{name}</strong>
                  <small>{c.products === 1 ? '1 product' : `${c.products} products`}. {open === c.key ? 'Close' : 'Edit'}</small>
                </button>
                <label className="tick">
                  <input type="checkbox" checked={c.visible} aria-label={`Show ${name}`} onChange={(e) => edit(c.key, { visible: e.target.checked })} /> Show
                </label>
              </div>
              {open === c.key && (
                <div className="manage__edit">
                  <Field label="Name" maxLength={60} value={c.name} autoFocus={!c.name} onChange={(e) => edit(c.key, { name: e.target.value })} />
                  <PhotoField
                    arch
                    label={`${name} photo`}
                    value={c.image_path || originalPhoto(c.slug)}
                    original={originalPhoto(c.slug)}
                    onChange={(photo) => edit(c.key, { image_path: photo === originalPhoto(c.slug) ? null : photo })}
                  />
                  <Field as="select" label="Collection" value={c.group_title} onChange={(e) => edit(c.key, { group_title: e.target.value })}>
                    {GROUPS.map((g) => <option key={g.id}>{g.title}</option>)}
                  </Field>
                  <Field as="textarea" label="Description" rows={2} maxLength={200} value={c.description} onChange={(e) => edit(c.key, { description: e.target.value })} />
                  <Field label="Small label (optional)" hint="For example: Stitched & Unstitched" maxLength={40} value={c.tag ?? ''} onChange={(e) => edit(c.key, { tag: e.target.value })} />
                  {c.products > 0 ? (
                    <p className="hint">To remove this category, first move or delete its products. To take it off the site now, untick Show.</p>
                  ) : (
                    <button type="button" className="link-btn" onClick={() => window.confirm(`Remove ${name}?`) && onChange((list) => list.filter((x) => x.key !== c.key))}>
                      <Trash2 size={16} aria-hidden="true" /> Remove category
                    </button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <button type="button" className="btn btn--line" onClick={add}><Plus size={18} aria-hidden="true" /> Add a category</button>
    </section>
  )
}
