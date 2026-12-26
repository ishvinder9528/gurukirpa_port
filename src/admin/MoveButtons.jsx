import { ChevronDown, ChevronUp } from 'lucide-react'

export const move = (list, index, by) => {
  const next = [...list]
  const [item] = next.splice(index, 1)
  next.splice(index + by, 0, item)
  return next
}

// Up and down buttons: easier than dragging on a phone, and they work with a keyboard.
export function MoveButtons({ name, index, count, onMove }) {
  return (
    <span className="move">
      <button type="button" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(-1)}><ChevronUp size={20} /></button>
      <button type="button" aria-label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(1)}><ChevronDown size={20} /></button>
    </span>
  )
}
