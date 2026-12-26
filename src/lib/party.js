import { useSite } from './site.js'

// The New Year and shop opening theme. It ends by itself; the owner can also switch it off in /admin/website.
export const YEAR = '2027'
export const MIDNIGHT = Date.parse('2027-01-01T00:00:00+05:30')
const ENDS = Date.parse('2027-02-01T00:00:00+05:30')

export const useParty = () => useSite().site.party && Date.now() < ENDS

export function timeLeft(now, until = MIDNIGHT) {
  const seconds = Math.max(0, Math.ceil((until - now) / 1000))
  return { days: Math.floor(seconds / 86400), hours: Math.floor(seconds / 3600) % 24, minutes: Math.floor(seconds / 60) % 60, seconds: seconds % 60 }
}
