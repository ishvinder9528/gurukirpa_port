import { useRef, useState } from 'react'
import { X } from 'lucide-react'
import ProductPhoto from './ProductPhoto.jsx'

export default function Gallery({ product }) {
  const images = product.product_images
  const track = useRef(null)
  const zoom = useRef(null)
  const [current, setCurrent] = useState(0)

  const show = (i) => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.current.scrollTo({ left: i * track.current.clientWidth, behavior: calm ? 'auto' : 'smooth' })
  }

  if (!images.length)
    return (
      <div className="gallery">
        <div className="photo gallery__main">
          <ProductPhoto alt={product.name} />
        </div>
      </div>
    )

  return (
    <div className="gallery">
      <ul
        className="photo gallery__main"
        ref={track}
        onScroll={(e) => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {images.map((image, i) => (
          <li key={image.path}>
            <button aria-label={`Enlarge photo ${i + 1} of ${images.length}`} onClick={() => zoom.current.showModal()}>
              <ProductPhoto image={image} alt={i === 0 ? product.name : ''} eager={i === 0} />
            </button>
          </li>
        ))}
      </ul>

      {images.length > 1 && (
        <div className="gallery__thumbs">
          {images.map((image, i) => (
            <button key={image.path} className="photo" aria-label={`Show photo ${i + 1}`} aria-current={i === current} onClick={() => show(i)}>
              <ProductPhoto image={image} small />
            </button>
          ))}
        </div>
      )}

      <dialog
        ref={zoom}
        className="zoom"
        aria-label={`${product.name}, large photo`}
        onClick={(e) => e.target === e.currentTarget && zoom.current.close()}
      >
        <ProductPhoto image={images[current]} alt={`${product.name}, photo ${current + 1}`} />
        <button className="icon-btn zoom__close" aria-label="Close" onClick={() => zoom.current.close()}>
          <X size={20} />
        </button>
      </dialog>
    </div>
  )
}
