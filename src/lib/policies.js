// The privacy and terms text describes only what this website does. The owner can change it in /admin/website.
// Returns has no default: only the owner can decide that.
export const POLICIES = {
  delivery: { title: 'Delivery', hint: 'Your charges are added above this automatically. Add things like how many days delivery takes.' },
  returns: { title: 'Returns and exchanges', hint: 'Say how many days customers have, what can be returned, and who pays for posting it back.' },
  privacy: {
    title: 'Privacy',
    hint: 'Describes what the website stores. Change it only if that changes.',
    text: `# What we collect
You can look around without signing in. To order, you sign in with Google, and we receive your name, email address and profile picture from Google. We never see your Google password.

When you order, we ask for your name, mobile number, delivery address and any note you add. When you pay, we ask for your UPI reference number. We never see your UPI PIN or bank details.

# What we use it for
We use these details to check your payment, pack and send your order, and contact you about it, including by email. Our emails are sent through a service called Resend. We share your name, address and mobile number with the courier who delivers it. We don’t sell your details.

# Where it is kept
Orders are stored in our database at Supabase, and the website runs on Netlify. To stop misuse, the website also counts attempts to order or track by internet address, and deletes those counts after about a day.

# On your device
Your cart, wishlist and recent order numbers are saved in your browser. Clearing your browser data removes them. We don’t show ads. The map comes from Google and the photos in the Instagram section come from Instagram or a service called Behold, and they may receive your internet address when those parts load.

# Your choices
Call or message us on WhatsApp to see, correct or delete the details we hold about you. We may need to keep order records for our accounts.`,
  },
  terms: {
    title: 'Terms',
    hint: 'Describes how ordering works. Change it to suit your shop.',
    text: `# Ordering
You need to sign in with Google to place an order.

Prices are in Indian rupees. The delivery charge is shown before you place your order. Placing an order reserves the items for you until the time shown on the payment page. Orders that aren’t paid by then are cancelled automatically.

# Payment
We accept UPI payment in advance and don’t offer cash on delivery. We confirm your order after we see your payment in our account.

# If we can’t send your order
If something turns out to be unavailable after you have paid, we will contact you and return your money for it.

# Colours and sizes
Colours can look slightly different on different screens. If you aren’t sure about a size or colour, message us before ordering.`,
  },
}

// "# " starts a heading; an empty line starts a new paragraph.
export function toBlocks(text) {
  const blocks = []
  for (const part of text.split(/\n\s*\n|\n(?=# )/)) {
    const [first, ...rest] = part.trim().split('\n')
    if (!first) continue
    if (first.startsWith('# ')) {
      blocks.push({ heading: first.slice(2).trim() })
      if (rest.join('\n').trim()) blocks.push({ text: rest.join('\n').trim() })
    } else blocks.push({ text: part.trim() })
  }
  return blocks
}
