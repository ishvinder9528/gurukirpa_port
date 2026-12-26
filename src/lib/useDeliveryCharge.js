import { useCallback, useEffect, useState } from 'react'
import { rpc } from './api.js'
import { isPincode } from './order.js'

// status: 'waiting' (address incomplete), 'loading', 'ok', 'none' (no delivery there) or 'error'
export function useDeliveryCharge({ pickup, state, pincode, subtotal }) {
  const [result, setResult] = useState({ status: 'waiting' })
  const [attempt, setAttempt] = useState(0)
  const pin = pincode.trim()

  useEffect(() => {
    if (pickup) return setResult({ status: 'ok', charge: 0 })
    if (!state || !isPincode(pin) || !subtotal) return setResult({ status: 'waiting' })
    let current = true
    setResult({ status: 'loading' })
    rpc('get_delivery_charge', { p_state: state, p_pincode: pin, p_subtotal: subtotal }).then(
      (charge) => current && setResult(charge == null ? { status: 'none' } : { status: 'ok', charge }),
      () => current && setResult({ status: 'error' }),
    )
    return () => {
      current = false
    }
  }, [pickup, state, pin, subtotal, attempt])

  return { ...result, reload: useCallback(() => setAttempt((n) => n + 1), []) }
}
