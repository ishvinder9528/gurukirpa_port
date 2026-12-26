import { sendOrderEmails } from '../lib/orderEmails.js'
import { SUPABASE_KEY, SUPABASE_URL } from '../../src/lib/supabaseConfig.js'

// Frees stock held by unpaid orders, sends order emails that failed earlier, and keeps the free Supabase project from pausing.
export default async function handler() {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/housekeeping`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: '{}',
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) console.error('[housekeeping] failed:', response.status, await response.text())
  await sendOrderEmails().catch((error) => console.error('[housekeeping] emails:', error.message))
}

export const config = { schedule: '@hourly' }
