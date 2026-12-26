import { sendOrderEmails } from '../lib/orderEmails.js'

// The website calls this after an order changes. It takes no input and tells the caller nothing.
export default async function handler() {
  try {
    await sendOrderEmails()
  } catch (error) {
    console.error('[order emails]', error.message)
  }
  return new Response(null, { status: 204 })
}

// Anyone can call this address, so each visitor gets at most 10 calls a minute. That protects the free plans.
export const config = {
  path: '/api/order-emails',
  method: 'POST',
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
