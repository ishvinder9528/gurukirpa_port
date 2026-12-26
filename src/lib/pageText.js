// Titles and descriptions used both in the browser and in the pages prepared for Google and WhatsApp.
export const PAGE_TEXT = {
  shop: ['Shop', 'Browse woollen suits, shawls, blazers, gowns, sharara sets, jeans and more at GuruKirpa Collection.'],
  about: ['About Us', 'The story of GuruKirpa Collection, a ladies’ suits, ethnic wear and winter fashion shop in Noorpur.'],
  contact: ['Contact', 'Call or WhatsApp GuruKirpa Collection, or get directions to the shop in Noorpur.'],
}
export const categoryText = (c) => [c.name, `${c.desc} Shop ${c.name} at GuruKirpa Collection.`.trim()]
export const productText = (p) => [p.name, p.description || `${p.name} at GuruKirpa Collection, Noorpur.`]
export const policyText = (title) => [title, `${title} at GuruKirpa Collection, Noorpur.`]
