import { useEffect, useState } from 'react'
import { MIDNIGHT, timeLeft, YEAR } from '../lib/party.js'

export default function Countdown() {
  const [now, setNow] = useState(Date.now)
  const over = now >= MIDNIGHT
  useEffect(() => {
    if (over) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [over])
  if (over) return null
  return (
    <div role="timer" aria-label={`Time until ${YEAR}`}>
      <dl className="countdown">
        {Object.entries(timeLeft(now)).map(([unit, value]) => (
          <div key={unit}>
            <dt>{unit}</dt>
            <dd>{String(value).padStart(2, '0')}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
