import { formatPrice } from '../lib/catalogue.js'

export default function Price({ product }) {
  if (product.price == null) return <span className="price">Ask for price</span>
  if (product.sale_price == null) return <span className="price">{formatPrice(product.price)}</span>
  return (
    <span className="price">
      <span className="visually-hidden">Sale price </span>
      <span className="price__sale">{formatPrice(product.sale_price)}</span>
      <span className="visually-hidden"> was </span>
      <s>{formatPrice(product.price)}</s>
    </span>
  )
}
