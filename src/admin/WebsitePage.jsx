import { useEffect, useMemo, useState } from 'react'
import { ArrowUp, Plus, Trash2 } from 'lucide-react'
import Field from '../components/Field.jsx'
import Editor, { useUnsaved } from './Editor.jsx'
import PhotoField from './PhotoField.jsx'
import { Problem } from './OrdersPage.jsx'
import { explain, useLoad } from './client.js'
import { forPreview, loadSite, saveSite } from './siteDraft.js'
import CategoriesTab from './CategoriesTab.jsx'
import { MoveButtons, move } from './MoveButtons.jsx'
import { loadCategories, saveCategories } from './categoryDraft.js'
import { GROUPS } from '../lib/categoryList.js'
import { POLICIES } from '../lib/policies.js'
import { DEFAULT_SITE, MAX_SLIDES, POLICY_NAMES, SECTIONS } from '../lib/siteContent.js'
import setupSql from '../../supabase/migrations/0002_site_content.sql?raw'

const loadAll = async () => {
  const site = await loadSite()
  return site.missing ? site : { site, categories: await loadCategories() }
}

export default function WebsitePage() {
  const { data, error, reload } = useLoad(loadAll)
  if (!data) return error ? <Problem text={error} retry={reload} /> : <p role="status">Loading website…</p>
  if (data.missing) return <Setup retry={reload} />
  return <WebsiteForm saved={data.site} savedCategories={data.categories} />
}

function Setup({ retry }) {
  const [copied, setCopied] = useState(false)
  return (
    <>
      <h1>Website</h1>
      <section className="card">
        <h2>One step first</h2>
        <p>The database needs a place to keep your website photos and text. Copy this, paste it into the Supabase SQL Editor and press Run.</p>
        <textarea className="sql" readOnly rows={8} value={setupSql} aria-label="SQL to run" onFocus={(e) => e.target.select()} />
        <div className="actions">
          <button className="btn btn--rani" onClick={() => navigator.clipboard.writeText(setupSql).then(() => setCopied(true), () => {})}>{copied ? 'Copied' : 'Copy'}</button>
          <button className="btn btn--line" onClick={retry}>I’ve run it</button>
        </div>
      </section>
    </>
  )
}

const TABS = [
  { id: 'home', label: 'Banners and photos', path: '/' },
  { id: 'sections', label: 'Home sections', path: '/' },
  { id: 'categories', label: 'Categories', path: '/' },
  { id: 'shop', label: 'Shop details', path: '/contact' },
  { id: 'policies', label: 'Policies' },
]
const linksTo = (categories) => [
  { to: '/shop', name: 'The whole shop' },
  ...GROUPS.flatMap((g) => [
    { to: `/shop?group=${g.id}`, name: g.title },
    // A new category gets its address when it is saved.
    ...categories.filter((c) => c.group_title === g.title && c.slug).map((c) => ({ to: `/shop/${c.slug}`, name: `– ${c.name}` })),
  ]),
]
const withKeys = (rows, old = []) => rows.map((r, i) => ({ ...r, key: old[i]?.key ?? crypto.randomUUID() }))

function WebsiteForm({ saved, savedCategories }) {
  const unsaved = useUnsaved()
  const [before, setBefore] = useState(saved)
  // Banners need a steady key while they are moved around.
  const [draft, setDraft] = useState(() => ({ ...saved, slides: saved.slides.map((s) => ({ ...s, key: crypto.randomUUID() })) }))
  const [categoriesBefore, setCategoriesBefore] = useState(savedCategories)
  const [categories, changeCategories] = useState(() => withKeys(savedCategories))
  const [tab, setTab] = useState(TABS[0])
  const [policy, setPolicy] = useState('returns')
  const [show, setShow] = useState({ slide: 0 })
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)

  const set = (change) => {
    unsaved.current = true
    setNote(null)
    setDraft((old) => ({ ...old, ...(typeof change === 'function' ? change(old) : change) }))
  }
  const setCategories = (change) => {
    unsaved.current = true
    setNote(null)
    changeCategories(change)
  }
  const data = useMemo(
    () => ({
      site: forPreview(draft),
      categories: forPreview(categories).map((c) => ({ ...c, slug: c.slug ?? c.key, name: c.name.trim() || 'New category' })),
    }),
    [draft, categories],
  )

  const save = async (e) => {
    e.preventDefault()
    if (busy) return
    const empty = draft.slides.findIndex((s) => !s.title.trim())
    if (empty >= 0) {
      setTab(TABS[0])
      setNote({ text: `Banner ${empty + 1} needs a heading.` })
      return
    }
    const unnamed = categories.findIndex((c) => c.name.trim().length < 2)
    if (unnamed >= 0) {
      setTab(TABS.find((t) => t.id === 'categories'))
      setNote({ text: `Category ${unnamed + 1} needs a name.` })
      return
    }
    setBusy(true)
    setNote(null)
    try {
      const content = await saveSite(draft, before)
      setBefore(content)
      setDraft((old) => ({ ...content, slides: content.slides.map((s, i) => ({ ...s, key: old.slides[i]?.key ?? crypto.randomUUID() })) }))
      const rows = await saveCategories(categories, categoriesBefore)
      setCategoriesBefore(rows)
      changeCategories((old) => withKeys(rows, old))
      unsaved.current = false
      setNote({ good: true, text: 'Saved. It’s on the website now.' })
    } catch (error) {
      setNote({ text: explain(error) })
    }
    setBusy(false)
  }

  const openTab = (next) => {
    setTab(next)
    setShow({ sections: { id: 'categories' }, home: { slide: 0, id: 'main' }, categories: { id: 'categories' }, shop: { id: 'location' } }[next.id] ?? { id: 'main' })
  }

  return (
    <Editor path={tab.path ?? `/policies/${policy}`} data={data} show={show}>
      <h1>Website</h1>
      <div className="filters" role="group" aria-label="Part of the website">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={t === tab} onClick={() => openTab(t)}>{t.label}</button>
        ))}
      </div>
      <form className="stack" onSubmit={save} noValidate>
        {tab.id === 'home' && <HomeFields draft={draft} set={set} setShow={setShow} links={linksTo(categories)} />}
        {tab.id === 'categories' && <CategoriesTab categories={categories} onChange={setCategories} setShow={setShow} />}
        {tab.id === 'sections' && <SectionsTab sections={draft.sections} set={set} setShow={setShow} />}
        {tab.id === 'shop' && (
          <section className="card">
            <h2>Shop details</h2>
            <Field as="textarea" label="Full address" hint="With PIN code. Shown on Contact and Home." rows={3} maxLength={300} value={draft.address} onChange={(e) => set({ address: e.target.value })} />
            <Field as="textarea" label="Opening hours" hint="For example: Every day, 10 am to 8 pm" rows={2} maxLength={200} value={draft.hours} onChange={(e) => set({ hours: e.target.value })} />
            <PhotoField label="Your photo" value={draft.owner} original={DEFAULT_SITE.owner} onChange={(owner) => set({ owner })} />
            <p className="hint">Your photo shows on Home and About.</p>
          </section>
        )}
        {tab.id === 'policies' && (
          <section className="card">
            <h2>Policies</h2>
            <div className="filters" role="group" aria-label="Policy">
              {POLICY_NAMES.map((name) => (
                <button key={name} type="button" aria-pressed={name === policy} onClick={() => setPolicy(name)}>{POLICIES[name].title}</button>
              ))}
            </div>
            <Field
              key={policy}
              as="textarea"
              label={POLICIES[policy].title}
              hint={POLICIES[policy].hint}
              rows={14}
              maxLength={8000}
              value={draft.policies[policy] || POLICIES[policy].text || ''}
              onChange={(e) => {
                const { value } = e.target
                set((old) => ({ policies: { ...old.policies, [policy]: value } }))
              }}
            />
            <p className="hint">Leave an empty line between paragraphs. Start a line with # to make it a heading.</p>
          </section>
        )}
        <div className="save-bar">
          <button className="btn btn--rani" disabled={busy}>{busy ? 'Saving…' : 'Save website'}</button>
          {note && <p role="status" className={note.good ? 'good' : 'field__error'}>{note.text}</p>}
        </div>
      </form>
    </Editor>
  )
}

function SectionsTab({ sections, set, setShow }) {
  const change = (next) => set((old) => ({ sections: next(old.sections) }))
  return (
    <section className="card">
      <h2>Home sections</h2>
      <p className="hint">Choose what shows under the banners on the home page, and in which order.</p>
      <ul className="manage">
        {sections.map((s, i) => (
          <li key={s.id} className={s.show ? undefined : 'is-off'}>
            <div className="manage__row">
              <MoveButtons
                name={SECTIONS[s.id]}
                index={i}
                count={sections.length}
                onMove={(by) => {
                  change((list) => move(list, i, by))
                  setShow({ id: PLACES[s.id] ?? s.id })
                }}
              />
              <span className="manage__name">
                <strong>{SECTIONS[s.id]}</strong>
                {s.id === 'arrivals' && <small>Shows only when you have products</small>}
              </span>
              <label className="tick">
                <input
                  type="checkbox"
                  checked={s.show}
                  aria-label={`Show ${SECTIONS[s.id]}`}
                  onChange={(e) => {
                    const show = e.target.checked
                    change((list) => list.map((x) => (x.id === s.id ? { ...x, show } : x)))
                    if (show) setShow({ id: PLACES[s.id] ?? s.id })
                  }}
                /> Show
              </label>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
// The map section keeps its old address, which other pages link to.
const PLACES = { visit: 'location' }

function HomeFields({ draft, set, setShow, links }) {
  const [added, setAdded] = useState(0)
  useEffect(() => {
    if (added) setShow({ slide: added })
  }, [added, setShow])
  const edit = (key, change) => set((old) => ({ slides: old.slides.map((s) => (s.key === key ? { ...s, ...change } : s)) }))
  return (
    <>
      <section className="card" onFocus={() => setShow({ id: 'new-year' })}>
        <h2>New Year and shop opening</h2>
        <p className="hint">Fireworks, the countdown, the ribbon, the lights and “Our shop is now online”. They go away by themselves on 1 February 2027.</p>
        <label className="tick">
          <input type="checkbox" checked={draft.party} onChange={(e) => set({ party: e.target.checked })} /> Show the New Year theme
        </label>
      </section>
      <section className="card">
        <h2>Banners</h2>
        <p className="hint">The big photos at the top of the home page. The first one is seen most.</p>
        {draft.slides.map((s, i) => (
          <fieldset key={s.key} className="banner" onFocus={() => setShow({ slide: i, id: 'main' })}>
            <legend>Banner {i + 1}</legend>
            <PhotoField arch label={`Banner ${i + 1} photo`} value={s.image} onChange={(image) => edit(s.key, { image })} />
            <Field label="Heading" maxLength={80} value={s.title} onChange={(e) => edit(s.key, { title: e.target.value })} />
            <Field as="textarea" label="Text" rows={2} maxLength={200} value={s.text} onChange={(e) => edit(s.key, { text: e.target.value })} />
            <Field as="select" label="“Shop now” opens" value={s.link} onChange={(e) => edit(s.key, { link: e.target.value })}>
              {!links.some((l) => l.to === s.link) && <option value={s.link}>{s.link}</option>}
              {links.map((l) => <option key={l.to} value={l.to}>{l.name}</option>)}
            </Field>
            <div className="actions">
              {i > 0 && (
                <button type="button" className="link-btn" aria-label={`Move banner ${i + 1} up`} onClick={() => set((old) => ({ slides: old.slides.toSpliced(i, 1).toSpliced(i - 1, 0, s) }))}>
                  <ArrowUp size={16} aria-hidden="true" /> Move up
                </button>
              )}
              {draft.slides.length > 1 && (
                <button type="button" className="link-btn" aria-label={`Remove banner ${i + 1}`} onClick={() => set((old) => ({ slides: old.slides.filter((x) => x.key !== s.key) }))}>
                  <Trash2 size={16} aria-hidden="true" /> Remove
                </button>
              )}
            </div>
          </fieldset>
        ))}
        {draft.slides.length < MAX_SLIDES && (
          <button
            type="button"
            className="btn btn--line"
            onClick={() => {
              setAdded(draft.slides.length)
              set((old) => ({ slides: [...old.slides, { key: crypto.randomUUID(), image: DEFAULT_SITE.slides[0].image, title: 'New heading', text: '', link: '/shop' }] }))
            }}
          >
            <Plus size={18} aria-hidden="true" /> Add a banner
          </button>
        )}
      </section>
      <section className="card" onFocus={() => setShow({ id: 'collections' })}>
        <h2>Collection photos</h2>
        {GROUPS.map((g) => (
          <PhotoField
            key={g.id}
            label={g.title}
            value={draft.collections[g.id]}
            original={DEFAULT_SITE.collections[g.id]}
            onChange={(photo) => set((old) => ({ collections: { ...old.collections, [g.id]: photo } }))}
          />
        ))}
      </section>
      <section className="card">
        <h2>Announcement</h2>
        <Field label="Line at the very top of every page" hint="For example, a festival sale. Leave empty to hide it." maxLength={120} value={draft.announcement} onChange={(e) => set({ announcement: e.target.value })} />
      </section>
    </>
  )
}
