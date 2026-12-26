import { useEffect, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { Search, SlidersHorizontal } from 'lucide-react'
import { ProductGrid } from './ProductGrid.jsx'
import { coloursOf, filterProducts, PRICE_RANGES, priceOf, sizesOf, SORTS } from '../lib/catalogue.js'

const FILTERS = ['q', 'size', 'colour', 'price', 'sort']

function Choice({ label, value, onChange, any, options, className = '' }) {
  return (
    <label className={`choice ${className}`}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {any && <option value="">{any}</option>}
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

const asOptions = (values) => values.map((v) => ({ id: v, label: v }))

// The filters live in the page address, so a filtered page can be shared and the back button works.
export default function ProductBrowser({ products, categories }) {
  const [params, setParams] = useSearchParams()
  const { hash, key } = useLocation()
  const search = useRef(null)
  const [open, setOpen] = useState(false)
  const value = (name) => params.get(name) ?? ''

  useEffect(() => {
    if (hash === '#search') search.current?.focus()
  }, [hash, key])

  const set = (name, next) =>
    setParams(
      (old) => {
        if (next) old.set(name, next)
        else old.delete(name)
        return old
      },
      { replace: true, preventScrollReset: true },
    )
  const clear = () => {
    lastSaved.current = ''
    setText('')
    setParams(
      (old) => {
        FILTERS.forEach((name) => old.delete(name))
        return old
      },
      { replace: true, preventScrollReset: true },
    )
  }

  // Typing filters straight away; the address follows after a short pause.
  const savedText = value('q')
  const [text, setText] = useState(savedText)
  const lastSaved = useRef(savedText)
  useEffect(() => {
    if (savedText === lastSaved.current) return
    lastSaved.current = savedText
    setText(savedText)
  }, [savedText])
  useEffect(() => {
    if (text === lastSaved.current) return
    const timer = setTimeout(() => {
      lastSaved.current = text
      set('q', text)
    }, 300)
    return () => clearTimeout(timer)
  }, [text])

  const inCategory = categories ? products.filter((p) => categories.includes(p.category_slug)) : products
  const variants = inCategory.flatMap((p) => p.product_variants)
  const sizes = sizesOf(variants)
  const colours = coloursOf(variants)
  const priced = inCategory.some((p) => priceOf(p) != null)
  const found = filterProducts(inCategory, {
    ...Object.fromEntries(FILTERS.map((name) => [name, value(name)])),
    q: text,
  })
  const chosen = ['size', 'colour', 'price'].filter(value).length
  const filtered = text !== '' || chosen > 0

  return (
    <div className="browser">
      <div className="browser__bar" role="search">
        <label className="choice choice--search">
          <span>Search</span>
          <Search size={18} aria-hidden="true" />
          <input
            ref={search}
            id="search"
            type="search"
            placeholder="Try “red anarkali”"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        {(sizes.length > 1 || colours.length > 1 || priced) && (
          <button type="button" className="btn btn--line browser__toggle" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>
            <SlidersHorizontal size={18} aria-hidden="true" /> Filters{chosen > 0 && ` (${chosen})`}
          </button>
        )}
        <div id="filters" className={`browser__filters ${open ? 'is-open' : ''}`}>
          {sizes.length > 1 && (
            <Choice label="Size" any="Any size" value={value('size')} onChange={(v) => set('size', v)} options={asOptions(sizes)} />
          )}
          {colours.length > 1 && (
            <Choice label="Colour" any="Any colour" value={value('colour')} onChange={(v) => set('colour', v)} options={asOptions(colours)} />
          )}
          {priced && (
            <Choice label="Price" any="Any price" value={value('price')} onChange={(v) => set('price', v)} options={PRICE_RANGES} />
          )}
        </div>
        <Choice className="choice--sort" label="Sort by" value={value('sort') || 'new'} onChange={(v) => set('sort', v === 'new' ? '' : v)} options={SORTS} />
      </div>

      <p className="browser__count">
        <span role="status">
          {found.length} {found.length === 1 ? 'product' : 'products'}
        </span>
        {filtered && (
          <button className="link-btn" onClick={clear}>
            Clear filters
          </button>
        )}
      </p>

      {found.length > 0 ? (
        <ProductGrid products={found} />
      ) : (
        <p className="notice">Nothing matches those filters. Try removing one, or ask us on WhatsApp.</p>
      )}
    </div>
  )
}
