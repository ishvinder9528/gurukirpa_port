import { useState } from 'react'
import { Shirt } from 'lucide-react'
import { photoUrl } from '../lib/api.js'

export default function ProductPhoto({ image, alt = '', small = false, eager = false }) {
  const [failed, setFailed] = useState(false)
  if (!image || failed)
    return (
      <span className="photo-missing" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        <Shirt size={40} strokeWidth={1.4} aria-hidden="true" />
      </span>
    )
  return (
    <img
      src={photoUrl(image.path, small)}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}
