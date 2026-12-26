import { useEffect, useState } from 'react'
import { Shirt } from 'lucide-react'
import { photoUrl } from '../lib/api.js'

// Any photo the owner can change. Shows a placeholder if it can't be loaded.
export default function SitePhoto({ path, alt = '', small = false, eager = false, ...rest }) {
  const [failed, setFailed] = useState(null)
  useEffect(() => setFailed(null), [path])
  if (path == null) return null
  if (!path || failed === path)
    return (
      <span className="photo-missing" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        <Shirt size={40} strokeWidth={1.4} aria-hidden="true" />
      </span>
    )
  return (
    <img
      src={photoUrl(path, small)}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(path)}
      {...rest}
    />
  )
}
