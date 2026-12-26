import { Link } from 'react-router'
import OwnerPhoto from '../components/OwnerPhoto.jsx'
import WhyUs from '../components/WhyUs.jsx'
import { PAGE_TEXT } from '../lib/pageText.js'
import { usePageMeta } from '../lib/usePageMeta.js'

export default function AboutPage() {
  usePageMeta(...PAGE_TEXT.about)
  return (
    <>
      <section className="page">
        <div className="container about">
          <OwnerPhoto />
          <div>
            <h1>A Noorpur shop for the clothes you’ll love</h1>
            <p className="lead">
              GuruKirpa Collection is your destination for beautiful ladies’ suits, elegant ethnic wear and stylish
              winter fashion.
            </p>
            <p>
              We bring together traditional suits, graceful ethnic styles and cozy winter pieces, so you can find
              something you love without going far. The designs are thoughtfully selected for everyday wear, festive
              occasions and special moments.
            </p>
            <div className="actions">
              <Link className="btn btn--rani" to="/shop" viewTransition>
                Shop the collection
              </Link>
              <Link className="btn btn--line" to="/contact#location" viewTransition>
                Visit the shop
              </Link>
            </div>
          </div>
        </div>
      </section>
      <WhyUs />
    </>
  )
}
