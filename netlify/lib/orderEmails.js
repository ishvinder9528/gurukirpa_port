import { SHOP, waLink } from '../../src/data.js'
import { photoUrl } from '../../src/lib/api.js'
import { formatPrice } from '../../src/lib/catalogue.js'
import { SUPABASE_URL } from '../../src/lib/supabaseConfig.js'

const FROM = `${SHOP.name} <orders@${new URL(SHOP.url).hostname}>`

const escape = (value) =>
  String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const deadline = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })

const address = (o) => [o.address, [o.city, o.state, o.pincode].filter(Boolean).join(', ')]
const orderPage = (o) => `${SHOP.url}/order/${encodeURIComponent(o.number)}`

// The three emails. `lines` is the message, `box` a highlighted note, `place` the block under the items.
const EMAILS = {
  owner_new: (o) => ({
    owner: true,
    subject: `New order ${o.number}, ${formatPrice(o.total)}`,
    title: 'You have a new order',
    lines: [`${o.customer_name} ordered for ${formatPrice(o.total)}.`],
    box: ['Check the payment', 'The customer pays by UPI after ordering. Open the order to see their UPI reference, and check that the money has arrived before you pack it.'],
    button: ['Open the order', `${SHOP.url}/admin/orders/${encodeURIComponent(o.number)}`],
    place: [o.fulfilment === 'pickup' ? 'Collecting from the shop' : 'Send to', [o.customer_name, ...(o.fulfilment === 'pickup' ? [] : address(o)), `Phone: ${o.phone}`, o.note && `Note: ${o.note}`]],
  }),
  placed: (o) => ({
    subject: `Thank you for your order ${o.number}`,
    title: 'Thank you for your order',
    lines: [`Hello ${o.customer_name},`, 'We have your order, and we are keeping your items for you.'],
    box: ['Haven’t paid yet?', `Pay ${formatPrice(o.total)} by UPI before ${deadline.format(new Date(o.expires_at))}, then enter your UPI reference on the order page. If you have already done this, we are checking your payment.`],
    button: ['Pay or track your order', orderPage(o)],
    place: o.fulfilment === 'pickup'
      ? ['Collect from', [SHOP.name, SHOP.location, 'Your order page shows when it is ready.']]
      : ['Delivering to', [o.customer_name, ...address(o), `Phone: ${o.phone}`]],
  }),
  delivered: (o) => {
    const done = o.fulfilment === 'pickup' ? 'collected' : 'delivered'
    return {
      subject: `Your order ${o.number} has been ${done}`,
      title: `Your order has been ${done}`,
      lines: [`Hello ${o.customer_name},`, 'Thank you for shopping with us. We hope you love it!'],
      box: ['Something not right?', `If ${o.fulfilment === 'pickup' ? 'there is a problem with your order' : 'your order hasn’t reached you, or there is a problem with it'}, reply to this email or message us on WhatsApp.`],
      button: ['Write a Google review', SHOP.review],
    }
  },
}

// Email apps ignore most modern CSS, so this is tables with inline styles.
const SERIF = 'font-family:Georgia,\'Times New Roman\',serif;font-weight:400'
const LINE = 'border-top:1px solid #ead9df'

function itemRow(i) {
  const photo = i.image_path && new URL(photoUrl(i.image_path, true), SHOP.url).href
  const options = [i.colour, i.size, `Quantity ${i.quantity}`].filter(Boolean).join(', ')
  return `<tr>
<td width="64" style="padding:12px 0;${LINE};vertical-align:top">${photo ? `<img src="${escape(photo)}" alt="" width="64" height="80" style="display:block;width:64px;height:80px;object-fit:cover;border-radius:8px;background:#fbf3f5">` : ''}</td>
<td style="padding:12px;${LINE};vertical-align:top"><strong>${escape(i.name)}</strong><br><span style="color:#6d5662;font-size:14px">${escape(options)}</span></td>
<td align="right" style="padding:12px 0;${LINE};vertical-align:top;white-space:nowrap">${escape(formatPrice(i.unit_price * i.quantity))}</td>
</tr>`
}

function toHtml(made, order, totals) {
  const [button, link] = made.button
  const lines = made.lines.map((line) => `<p style="margin:0 0 12px">${escape(line)}</p>`).join('\n')
  const totalRows = totals.map(([name, price], n) => {
    const last = n === totals.length - 1
    const style = last ? `padding:12px 0 0;${LINE};font-size:18px;font-weight:bold` : 'padding:4px 0;color:#6d5662'
    return `<tr><td style="${style}">${escape(name)}</td><td align="right" style="${style}">${escape(price)}</td></tr>`
  }).join('\n')
  const place = made.place && `<h2 style="margin:32px 0 8px;font-size:20px;line-height:1.3;${SERIF}">${escape(made.place[0])}</h2>
<p style="margin:0">${made.place[1].filter(Boolean).map(escape).join('<br>')}</p>`

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${escape(made.subject)}</title></head>
<body style="margin:0;padding:0;background:#fbf3f5">
<div style="display:none;max-height:0;overflow:hidden">${escape(made.lines.at(-1))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf3f5"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;color:#2b1420;font:16px/1.6 Arial,Helvetica,sans-serif;text-align:left">
<tr><td align="center" style="padding:0 0 20px"><a href="${SHOP.url}" style="color:#2b1420;text-decoration:none"><img src="${SHOP.url}/images/logo.png" alt="" width="72" height="65" style="display:block;margin:0 auto 4px;border:0"><span style="font-size:22px;${SERIF}">${escape(SHOP.name)}</span></a></td></tr>
<tr><td align="center" bgcolor="#3b0f24" style="padding:36px 24px;background:#3b0f24;border-bottom:4px solid #c9a063;border-radius:12px 12px 0 0;color:#ffffff">
<h1 style="margin:0 0 8px;font-size:30px;line-height:1.2;color:#ffffff;${SERIF}">${escape(made.title)}</h1>
<p style="margin:0;color:#f0dfe5">Order ${escape(order.number)}</p></td></tr>
<tr><td bgcolor="#ffffff" style="padding:28px 24px 32px;background:#ffffff;border-radius:0 0 12px 12px">
${lines}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0"><tr><td bgcolor="#fbf3f5" style="padding:16px;background:#fbf3f5;border-radius:8px"><strong>${escape(made.box[0])}</strong><br>${escape(made.box[1])}</td></tr></table>
<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr><td align="center" bgcolor="#b5124f" style="background:#b5124f;border-radius:999px"><a href="${escape(link)}" style="display:inline-block;padding:14px 28px;color:#ffffff;font-weight:bold;text-decoration:none">${escape(button)}</a></td></tr></table>
<h2 style="margin:32px 0 12px;font-size:20px;line-height:1.3;${SERIF}">${made.owner ? 'Items' : 'What you ordered'}</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${order.items.map(itemRow).join('\n')}
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding-top:12px;${LINE}">
${totalRows}
</table>
${place || ''}
</td></tr>
<tr><td align="center" style="padding:24px 12px;color:#6d5662;font-size:14px">${made.owner ? '' : `Questions? Reply to this email or <a href="${escape(waLink(`Hello, I have a question about order ${order.number}`))}" style="color:#b5124f">message us on WhatsApp</a>.<br>`}${escape(SHOP.name)}, ${escape(SHOP.location)}<br><a href="${SHOP.instagram}" style="color:#b5124f">Instagram</a> &nbsp; <a href="${SHOP.url}" style="color:#b5124f">${new URL(SHOP.url).hostname}</a></td></tr>
</table>
</td></tr></table>
</body></html>`
}

// Returns the message for Resend, or null if there is nobody to send it to or we no longer send that kind.
export function buildEmail({ kind, email, order }, ownerEmail) {
  const made = EMAILS[kind]?.(order)
  const to = made?.owner ? ownerEmail : email
  if (!made || !to) return null
  const totals = [
    ['Items', formatPrice(order.subtotal)],
    ['Delivery', order.fulfilment === 'pickup' ? 'Shop pickup' : order.delivery_charge ? formatPrice(order.delivery_charge) : 'Free'],
    ['Total', formatPrice(order.total)],
  ]
  const items = order.items.map((i) => `${[i.name, i.colour, i.size].filter(Boolean).join(', ')} × ${i.quantity}: ${formatPrice(i.unit_price * i.quantity)}`)
  const text = [
    ...made.lines, '', made.box.join(' '), '', `${made.button[0]}: ${made.button[1]}`, '',
    `Order ${order.number}`, ...items, ...totals.map((row) => row.join(': ')), '',
    ...(made.place ? [`${made.place[0]}:`, ...made.place[1].filter(Boolean), ''] : []),
    `${SHOP.name}, WhatsApp ${SHOP.phones[0].display}`,
  ].join('\n')
  const replyTo = made.owner ? email : ownerEmail
  return { from: FROM, to: [to], subject: made.subject, html: toHtml(made, order, totals), text, ...(replyTo && { reply_to: replyTo }) }
}

// Sends the emails that are due. Safe to call at any time and by anyone: each email goes out once.
export async function sendOrderEmails() {
  const { RESEND_API_KEY: mailKey, SUPABASE_SECRET_KEY: dbKey, ORDER_ALERT_EMAIL: ownerEmail } = process.env
  if (!mailKey || !dbKey || !ownerEmail) return 0
  const rpc = async (name, args) => {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: dbKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(8_000),
    })
    if (!response.ok) throw new Error(`${name} returned ${response.status}`)
    return response.status === 204 ? null : response.json()
  }

  let sent = 0
  for (const due of await rpc('claim_order_emails', {})) {
    try {
      const message = buildEmail(due, ownerEmail)
      if (message) {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          // The key stops a second copy if an earlier try did get through.
          headers: { Authorization: `Bearer ${mailKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `order-email/${due.id}` },
          body: JSON.stringify(message),
          signal: AbortSignal.timeout(8_000),
        })
        if (!response.ok) {
          const problem = await response.json().catch(() => ({}))
          // Already sent earlier, and the order has changed since.
          if (problem.name !== 'invalid_idempotent_request') throw new Error(`Resend returned ${response.status} ${problem.name ?? ''}`)
        }
        sent++
      }
      await rpc('finish_order_email', { p_id: due.id })
    } catch (error) {
      // It stays on the list; the hourly job tries again.
      console.error(`[order emails] ${due.kind} for ${due.order.number} not sent:`, error.message)
    }
  }
  return sent
}
