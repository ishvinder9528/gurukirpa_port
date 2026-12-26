import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { MessageCircle, Share2, ShoppingBag } from 'lucide-react'
import BuyBar from '../components/BuyBar.jsx'
import BuyingFacts from '../components/BuyingFacts.jsx'
import Gallery from '../components/Gallery.jsx'
import Price from '../components/Price.jsx'
import { LoadError, ProductGrid } from '../components/ProductGrid.jsx'
import VariantPicker from '../components/VariantPicker.jsx'
import WishlistButton from '../components/WishlistButton.jsx'
import NotFound from './NotFound.jsx'
import { SHOP, waLink } from '../data.js'
import { photoUrl, useProducts } from '../lib/api.js'
import { addToCart, showCart } from '../lib/cart.js'
import { formatPrice, isSoldOut, priceOf, relatedTo } from '../lib/catalogue.js'
import { productText } from '../lib/pageText.js'
import { useCategories } from '../lib/site.js'
import { usePageMeta } from '../lib/usePageMeta.js'

export default function Product() {
  const { slug } = useParams()
  const { status, products } = useProducts()
  const product = products.find((p) => p.slug === slug)

  if (product) return <ProductView key={product.id + (product.previewKey ?? '')} product={product} products={products} />
  if (status === 'ok') return <NotFound />
  return (
    <section className="page">
      <div className="container">
        {status === 'error' ? (
          <LoadError />
        ) : (
          <div className="category" role="status" aria-label="Loading product">
            <div className="photo gallery__main card-loading" />
          </div>
        )}
      </div>
    </section>
  )
}

function useProductData(product, url) {
  useEffect(() => {
    if (priceOf(product) == null) return
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description || undefined,
      image: product.product_images.map((i) => photoUrl(i.path)),
      offers: {
        '@type': 'Offer',
        url,
        price: priceOf(product),
        priceCurrency: 'INR',
        availability: `https://schema.org/${isSoldOut(product) ? 'OutOfStock' : 'InStock'}`,
      },
    })
    document.head.appendChild(script)
    return () => script.remove()
  }, [product, url])
}

function StockNote({ product, variant, missed }) {
  if (isSoldOut(product)) return <p className="stock">Sold out. Message us to ask when it’s back.</p>
  if (!variant)
    return missed ? (
      <p className="stock field__error">Choose a size first.</p>
    ) : (
      <p className="stock">Choose a size to check stock.</p>
    )
  if (variant.stock === 0) return <p className="stock">Sold out in this option.</p>
  if (variant.stock <= 3) return <p className="stock stock--low">Only {variant.stock} left</p>
  return <p className="stock">In stock</p>
}

function ProductView({ product, products }) {
  const variants = product.product_variants
  const first = variants.find((v) => v.stock > 0) ?? variants[0]
  const [colour, setColour] = useState(first?.colour ?? '')
  const [size, setSize] = useState(new Set(variants.map((v) => v.size)).size === 1 ? first.size : null)
  const [copied, setCopied] = useState(false)
  const [missed, setMissed] = useState(false)
  const mainButton = useRef(null)

  const category = useCategories().categories.find((c) => c.slug === product.category_slug)
  const url = `${SHOP.url}/product/${product.slug}`
  const price = priceOf(product)
  const variant = variants.find((v) => v.colour === colour && v.size === size)
  const related = relatedTo(product, products)

  usePageMeta(...productText(product))
  useProductData(product, url)

  const canBuy = price != null && !isSoldOut(product)
  const add = () => {
    if (!variant) {
      setMissed(true)
      document.querySelector('input[name="size"]')?.focus()
      return
    }
    addToCart(variant)
    showCart(true)
  }

  const pickColour = (next) => {
    setColour(next)
    if (!variants.some((v) => v.colour === next && v.size === size)) setSize(null)
  }

  const question = [
    `Hello GuruKirpa Collection, I am interested in ${product.name}.`,
    colour && `Colour: ${colour}`,
    size && `Size: ${size}`,
    url,
  ]
    .filter(Boolean)
    .join('\n')

  const share = async () => {
    if (navigator.share) {
      await navigator.share({ title: product.name, url }).catch(() => {})
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${product.name} ${url}`)}`, '_blank', 'noopener')
    }
  }

  return (
    <section className="page">
      <div className="container">
        <div className="category product">
          <Gallery product={product} />
          <div className="category__text">
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link to="/shop" viewTransition>Shop</Link>
              {category && <Link to={`/shop/${category.slug}`} viewTransition>{category.name}</Link>}
            </nav>
            <h1>{product.name}</h1>
            <div className="product__price">
              <Price product={product} />
              {product.sale_price != null && (
                <span className="save">You save {formatPrice(product.price - product.sale_price)}</span>
              )}
            </div>

            <VariantPicker variants={variants} size={size} colour={colour} onSize={setSize} onColour={pickColour} />
            <div role="status">
              <StockNote product={product} variant={variant} missed={missed} />
            </div>

            <div className="actions">
              {canBuy && (
                <button ref={mainButton} className="btn btn--rani" onClick={add} disabled={variant?.stock === 0}>
                  <ShoppingBag size={18} aria-hidden="true" /> Add to cart
                </button>
              )}
              <a className={`btn ${canBuy ? 'btn--line' : 'btn--whatsapp'}`} href={waLink(question)} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={18} aria-hidden="true" /> {price == null ? 'Ask for the price' : 'Ask on WhatsApp'}
              </a>
              <WishlistButton product={product} />
              <button className="heart" aria-label="Share this product" onClick={share}>
                <Share2 size={20} aria-hidden="true" />
              </button>
              <span role="status" className="copied">{copied && 'Link copied'}</span>
            </div>

            {canBuy && <BuyingFacts />}
            {product.description && <p className="product__description">{product.description}</p>}
            {(product.fabric || product.stitching) && (
              <dl className="facts">
                {product.fabric && <div><dt>Fabric</dt><dd>{product.fabric}</dd></div>}
                {product.stitching && <div><dt>Type</dt><dd>{product.stitching === 'stitched' ? 'Stitched, ready to wear' : 'Unstitched fabric'}</dd></div>}
              </dl>
            )}
          </div>
        </div>

        {related.length > 0 && (
          <>
            <h2 className="more-title">More {category?.name}</h2>
            <ProductGrid products={related} />
          </>
        )}
      </div>
      {canBuy && <BuyBar product={product} button={mainButton} onAdd={add} disabled={variant?.stock === 0} />}
    </section>
  )
}
