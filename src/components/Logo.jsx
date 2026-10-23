import { useState } from 'react'

// Replace public/images/logo.png with the shop logo. Until it exists, a text monogram is shown.
export default function Logo({ light = false, size = 44 }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className={`logo ${light ? 'logo--light' : ''}`}>
      {!failed ? (
        <img
          src="/images/logo.png"
          alt="GuruKirpa Collection logo"
          height={size}
          style={{ height: size, width: 'auto', objectFit: 'contain' }}
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="logo__mark" style={{ width: size, height: size }} aria-hidden="true">
          GK
        </span>
      )}
      <span className="logo__text">
        <strong>GuruKirpa</strong>
        <small>Collection</small>
      </span>
    </span>
  )
}
