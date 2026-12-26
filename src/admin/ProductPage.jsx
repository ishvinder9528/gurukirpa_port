import { useCallback, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Field from '../components/Field.jsx'
import Editor, { useUnsaved } from './Editor.jsx'
import PhotoPicker from './PhotoPicker.jsx'
import VariantRows, { newVariant } from './VariantRows.jsx'
import { Problem } from './OrdersPage.jsx'
import { db, explain, friendly, run, useLoad } from './client.js'
import { checkProduct } from './rules.js'
import { deleteProduct, saveProduct } from './saveProduct.js'
import { GROUPS } from '../lib/categoryList.js'
import { loadProducts } from '../lib/api.js'

export default function ProductPage() {
  const { id } = useParams()
  const isNew = id === 'new'
  const load = useCallback(
    async () => {
      if (isNew) return null
      const [product] = await run(db.from('products').select('*,product_images(*),product_variants(*)').eq('id', id))
      if (!product) throw friendly('This product no longer exists.')
      return product
    },
    [id, isNew],
  )
  const { data, error, reload } = useLoad(load)
  if (isNew) return <ProductForm key="new" />
  if (error) return <Problem text={error} retry={reload} />
  if (!data) return <p role="status">Loading product…</p>
  return <ProductForm key={data.id} before={data} />
}

const toForm = (p) => ({
  id: p?.id ?? crypto.randomUUID(),
  name: p?.name ?? '',
  category_slug: p?.category_slug ?? '',
  description: p?.description ?? '',
  fabric: p?.fabric ?? '',
  stitching: p?.stitching ?? '',
  price: p?.price ?? '',
  sale_price: p?.sale_price ?? '',
  visible: p?.visible ?? true,
  featured: p?.featured ?? false,
  photos: [...(p?.product_images ?? [])].sort((a, b) => a.sort - b.sort),
  variants: p ? p.product_variants.map((v) => ({ ...v })) : [newVariant()],
})

// The form as the shop would see it, for the preview.
const amount = (value) => (/^\d+$/.test(String(value).trim()) ? Number(value) : null)
function toProduct(form, before) {
  const price = amount(form.price)
  const sale = amount(form.sale_price)
  return {
    ...form,
    slug: 'preview',
    name: form.name.trim() || 'Product name',
    price,
    sale_price: price != null && sale != null && sale < price ? sale : null,
    created_at: before?.created_at ?? new Date().toISOString(),
    photos: undefined,
    variants: undefined,
    product_images: form.photos.map((p, sort) => ({ path: p.preview ?? p.path, sort })),
    product_variants: form.variants.map((v) => ({ id: v.id, size: v.size.trim(), colour: v.colour.trim(), stock: amount(v.stock) ?? 0 })),
    previewKey: form.variants.map((v) => `${v.size}/${v.colour}`).join(),
  }
}

const loadNames = () => run(db.from('categories').select('slug,name,group_title,visible').order('sort'))

function ProductForm({ before }) {
  const { data: categories, error: categoriesError } = useLoad(loadNames)
  const navigate = useNavigate()
  const element = useRef(null)
  const [form, setForm] = useState(() => toForm(before))
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(null)

  const unsaved = useUnsaved()
  const data = useMemo(() => ({ product: toProduct(form, before) }), [form, before])

  const set = (name, value) => {
    unsaved.current = true
    setForm((old) => ({ ...old, [name]: typeof value === 'function' ? value(old[name]) : value }))
    setErrors((old) => ({ ...old, [name]: undefined }))
  }
  const field = (name) => ({ name, value: form[name], error: errors[name], onChange: (e) => set(name, e.target.value) })

  const work = async (label, action) => {
    setBusy(label)
    setProblem(null)
    try {
      await action()
      unsaved.current = false
      loadProducts()
      navigate('/admin/products')
    } catch (error) {
      setProblem(explain(error))
      setBusy(null)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    if (busy) return
    const found = checkProduct(form)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) return (element.current.elements[first] ?? element.current.querySelector('.variants input'))?.focus()
    work('save', () => saveProduct(form, before))
  }

  return (
    <Editor path="/product/preview" data={data}>
    <form className="product-form" ref={element} onSubmit={submit} noValidate>
      <p className="crumbs"><Link to="/admin/products">Products</Link></p>
      <h1>{before ? before.name : 'Add product'}</h1>

      <section className="card">
      <PhotoPicker photos={form.photos} onChange={(change) => set('photos', change)} />

      <Field label="Name" maxLength={120} {...field('name')} />
      {categoriesError && <p className="field__error" role="alert">{categoriesError}</p>}
      <Field as="select" label="Category" {...field('category_slug')}>
        <option value="">{categories ? 'Choose a category' : 'Loading categories…'}</option>
        {!categories && form.category_slug && <option value={form.category_slug}>{form.category_slug}</option>}
        {GROUPS.map((g) => (
          <optgroup key={g.id} label={g.title}>
            {(categories ?? []).filter((c) => c.group_title === g.title).map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}{!c.visible && ' (hidden)'}</option>
            ))}
          </optgroup>
        ))}
      </Field>

      <div className="field-pair">
        <Field label="Price (₹)" hint="Empty shows “Ask for price”" inputMode="numeric" {...field('price')} />
        <Field label="Sale price (₹)" hint="Only if it’s on sale" inputMode="numeric" {...field('sale_price')} />
      </div>

      </section>

      <section className="card">
      <VariantRows variants={form.variants} error={errors.variants} onChange={(change) => set('variants', change)} />

      </section>

      <section className="card">
      <Field as="textarea" label="Description" rows={4} maxLength={2000} {...field('description')} />
      <div className="field-pair">
        <Field label="Fabric" maxLength={80} {...field('fabric')} />
        <Field as="select" label="Type" {...field('stitching')}>
          <option value="">Doesn’t apply</option>
          <option value="stitched">Stitched</option>
          <option value="unstitched">Unstitched</option>
        </Field>
      </div>

      <label className="tick"><input type="checkbox" checked={form.visible} onChange={(e) => set('visible', e.target.checked)} /> Show in the shop</label>
      <label className="tick"><input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} /> Show first on the home page</label>

      </section>

      {problem && <p className="field__error" role="alert">{problem}</p>}
      <div className="save-bar">
        <button className="btn btn--rani" disabled={busy}>{busy === 'save' ? 'Saving…' : 'Save product'}</button>
        {before && (
          <button
            type="button"
            className="link-btn"
            disabled={busy}
            onClick={() => window.confirm(`Delete ${before.name} for good? To take it out of the shop for now, untick “Show in the shop” instead.`) && work('delete', () => deleteProduct(before))}
          >
            Delete product
          </button>
        )}
      </div>
    </form>
    </Editor>
  )
}
