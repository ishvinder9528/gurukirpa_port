export const SHOP = {
  name: 'GuruKirpa Collection',
  tagline: 'Ladies Suits & Winter Wear',
  location: 'Noorpur',
  phones: [
    { display: '+91-9319141313', tel: '+919319141313', wa: '919319141313' },
    { display: '+91-7302033133', tel: '+917302033133', wa: '917302033133' },
  ],
  instagram: 'https://www.instagram.com/gurukirpa.13',
  maps: 'https://maps.app.goo.gl/VczbnvmLSqRMPkYNA',
  review: 'https://g.page/r/CSu3-zlv0TeaEBM/review',
  mapEmbed:
    'https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d3484.4472082846446!2d78.4084207!3d29.1514911!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390bbba19d439efb%3A0x9a37d16f39fbb72b!2sGuruKirpa%20Collection!5e0!3m2!1sen!2sin!4v1792761905014!5m2!1sen!2sin',
}

export const waLink = (text, phone = SHOP.phones[0].wa) =>
  `https://wa.me/${phone}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'collections', label: 'Collections' },
  { id: 'about', label: 'About Us' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'location', label: 'Location' },
  { id: 'contact', label: 'Contact' },
]

// Drop a photo named <slug>.jpg (or .webp/.png via `image`) into public/images/categories/ to replace the placeholder.
export const CATEGORY_GROUPS = [
  {
    title: 'Winter Collection',
    blurb: 'Warm, cozy and stylish pieces for the cold season.',
    items: [
      { slug: 'woollen-suits', name: 'Woollen Suits', tag: 'Stitched & Unstitched', desc: 'Soft woollen suit sets in rich colours and prints.' },
      { slug: 'stoles-shawls', name: 'Stoles & Shawls', desc: 'Elegant wraps to layer over any outfit.' },
      { slug: 'woollen-leggings', name: 'Woollen Leggings', desc: 'Warm, comfortable leggings for daily winter wear.' },
      { slug: 'blazers', name: 'Blazers', desc: 'Sharp, polished layers for a smart look.' },
      { slug: 'cardigans', name: 'Cardigans', desc: 'Easy, cozy knits to pair with everything.' },
      { slug: 'woollen-trousers', name: 'Woollen Trousers', desc: 'Warm trousers and Korean-style pants.' },
      { slug: 'woollen-caps', name: 'Woollen Caps', desc: 'Snug caps to finish your winter look.' },
    ],
  },
  {
    title: 'Ethnic Wear',
    blurb: 'Traditional elegance for festive days and special moments.',
    items: [
      { slug: 'suits', name: 'Suits', tag: 'Stitched & Unstitched', desc: 'Beautiful ladies’ suits for everyday and festive wear.' },
      { slug: 'gowns', name: 'Gowns', desc: 'Graceful gowns for occasions and celebrations.' },
      { slug: 'sharara-sets', name: 'Sharara Sets', desc: 'Flowing sharara sets with an elegant finish.' },
      { slug: 'dupattas', name: 'Dupattas', desc: 'Finishing touches to complete your suit.' },
    ],
  },
  {
    title: 'Western & Contemporary',
    blurb: 'Modern, easy styles for a fresh everyday look.',
    items: [
      { slug: 'crop-tops', name: 'Crop Tops', desc: 'Trendy tops for a youthful, modern wardrobe.' },
      { slug: 'palazzo-pants', name: 'Palazzo Pants', desc: 'Comfortable, flowy palazzos in many styles.' },
      { slug: 'jeans', name: 'Jeans', desc: 'Everyday denim in flattering fits.' },
    ],
  },
]

export const WHY = [
  { icon: 'Sparkles', title: 'Beautiful Fashion Collections', text: 'Thoughtfully selected designs for everyday wear, festivals and special moments.' },
  { icon: 'Scissors', title: 'Stitched & Unstitched Options', text: 'Choose ready-to-wear suits or unstitched fabric to tailor your way.' },
  { icon: 'Snowflake', title: 'Winter & Ethnic Wear', text: 'From cozy woollens to elegant ethnic styles, all under one roof.' },
  { icon: 'HeartHandshake', title: 'Friendly Customer Service', text: 'Visit the shop, call us or message on WhatsApp. We are happy to help.' },
]

// Add genuine customer testimonials here ONLY when supplied: { name: 'Customer name', text: '...' }
export const TESTIMONIALS = []
