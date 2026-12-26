import { useState } from 'react'
import { ImageUp } from 'lucide-react'
import { explain } from './client.js'
import { preparePhoto } from './photos.js'
import { photoUrl } from '../lib/api.js'

// One replaceable photo. The value is a saved path, or a new photo that uploads on save.
export default function PhotoField({ label, value, original, arch = false, onChange }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(null)
  const pick = async (e) => {
    const [file] = e.target.files
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setProblem(null)
    try {
      onChange(await preparePhoto(file))
    } catch (error) {
      setProblem(explain(error))
    }
    setBusy(false)
  }
  return (
    <div className="photo-field">
      <span className={arch ? 'arch' : 'photo'}>{value && <img src={value.preview ?? photoUrl(value, true)} alt="" />}</span>
      <div>
        <strong>{label}</strong>
        <label className="btn btn--line">
          <input type="file" accept="image/*" disabled={busy} onChange={pick} aria-label={`Change photo: ${label}`} />
          <ImageUp size={18} aria-hidden="true" /> {busy ? 'Opening…' : value ? 'Change photo' : 'Add photo'}
        </label>
        {original && value !== original && (
          <button type="button" className="link-btn" onClick={() => onChange(original)} aria-label={`Use the original photo: ${label}`}>Use the original</button>
        )}
        {problem && <p className="field__error" role="alert">{problem}</p>}
      </div>
    </div>
  )
}
