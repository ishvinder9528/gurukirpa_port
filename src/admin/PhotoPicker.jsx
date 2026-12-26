import { useState } from 'react'
import { ArrowLeft, Camera, X } from 'lucide-react'
import { explain } from './client.js'
import { preparePhoto } from './photos.js'
import { photoUrl } from '../lib/api.js'

const MOST = 8

export default function PhotoPicker({ photos, onChange }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(null)

  const add = async (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    setBusy(true)
    setProblem(files.length > MOST - photos.length ? `Only ${MOST} photos fit. The extra ones were left out.` : null)
    // One at a time: phones run out of memory opening many large photos together.
    for (const file of files.slice(0, MOST - photos.length)) {
      try {
        const photo = await preparePhoto(file)
        onChange((list) => [...list, photo])
      } catch (error) {
        setProblem(explain(error))
      }
    }
    setBusy(false)
  }
  const first = (i) => onChange((list) => [list[i], ...list.filter((_, n) => n !== i)])

  return (
    <fieldset className="photos">
      <legend>Photos</legend>
      <p className="hint">The first photo is the one shown in the shop. Tall photos look best.</p>
      <ul>
        {photos.map((p, i) => (
          <li key={p.id}>
            <span className="photo"><img src={p.preview ?? photoUrl(p.path, true)} alt={`Photo ${i + 1}`} /></span>
            <button type="button" className="photos__remove" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange((list) => list.filter((x) => x.id !== p.id))}>
              <X size={18} />
            </button>
            {i > 0 && (
              <button type="button" className="link-btn" aria-label={`Make photo ${i + 1} the first`} onClick={() => first(i)}>
                <ArrowLeft size={14} aria-hidden="true" /> First
              </button>
            )}
          </li>
        ))}
        {photos.length < MOST && (
          <li>
            <label className="photos__add">
              <input type="file" accept="image/*" multiple disabled={busy} onChange={add} />
              <Camera size={26} aria-hidden="true" />
              {busy ? 'Adding…' : 'Add photos'}
            </label>
          </li>
        )}
      </ul>
      {problem && <p className="field__error" role="alert">{problem}</p>}
    </fieldset>
  )
}
