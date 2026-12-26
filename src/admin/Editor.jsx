import { useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router'
import { Monitor, Smartphone } from 'lucide-react'

// Asks before leaving a page with changes that aren't saved. Set the returned ref to true or false.
export function useUnsaved() {
  const unsaved = useRef(false)
  useEffect(() => {
    const warn = (e) => unsaved.current && e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])
  useBlocker(() => unsaved.current && !window.confirm('Leave without saving your changes?'))
  return unsaved
}

const WIDE = window.matchMedia('(min-width: 1100px)')
function useWide() {
  const [wide, setWide] = useState(WIDE.matches)
  useEffect(() => {
    const update = () => setWide(WIDE.matches)
    WIDE.addEventListener('change', update)
    return () => WIDE.removeEventListener('change', update)
  }, [])
  return wide
}

// A form with the real shop page beside it. On phones, two buttons switch between them.
export default function Editor({ path, data, show, children }) {
  const wide = useWide()
  const [view, setView] = useState('edit')
  return (
    <div className="editor">
      {!wide && (
        <div className="switch" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'edit'} onClick={() => setView('edit')}>Edit</button>
          <button type="button" aria-pressed={view === 'preview'} onClick={() => setView('preview')}>Preview</button>
        </div>
      )}
      <div className="editor__form" hidden={!wide && view !== 'edit'}>{children}</div>
      {(wide || view === 'preview') && <Preview path={path} data={data} show={show} />}
    </div>
  )
}

const SCREENS = { phone: 390, computer: 1280 }

function Preview({ path, data, show }) {
  const [screen, setScreen] = useState('phone')
  const [box, setBox] = useState({ width: 390, height: 700 })
  const holder = useRef(null)
  const frame = useRef(null)
  const latest = useRef()
  latest.current = { ...data, show }

  const send = (message) => frame.current?.contentWindow?.postMessage({ type: 'preview', ...message }, window.location.origin)

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => setBox({ width: entry.contentRect.width, height: entry.contentRect.height }))
    watcher.observe(holder.current)
    return () => watcher.disconnect()
  }, [])
  useEffect(() => {
    const onMessage = (event) => {
      if (event.source === frame.current?.contentWindow && event.data?.type === 'preview-ready') send(latest.current)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])
  useEffect(() => send(data), [data])
  useEffect(() => send({ show }), [show])

  const width = SCREENS[screen]
  const scale = Math.min(1, box.width / width)
  return (
    <section className="preview" aria-label="Preview">
      <div className="preview__bar">
        <p>Preview. Customers see this after you save.</p>
        <div className="switch" role="group" aria-label="Screen size">
          <button type="button" aria-pressed={screen === 'phone'} aria-label="Phone" onClick={() => setScreen('phone')}><Smartphone size={18} /></button>
          <button type="button" aria-pressed={screen === 'computer'} aria-label="Computer" onClick={() => setScreen('computer')}><Monitor size={18} /></button>
        </div>
      </div>
      <div className="preview__screen" ref={holder}>
        <iframe
          ref={frame}
          key={path}
          title="Preview of the shop page"
          src={`${path}${path.includes('?') ? '&' : '?'}preview=1`}
          onLoad={() => send(latest.current)}
          style={{ width, height: box.height / scale, transform: `scale(${scale})`, marginLeft: Math.max(0, (box.width - width * scale) / 2) }}
        />
      </div>
    </section>
  )
}
