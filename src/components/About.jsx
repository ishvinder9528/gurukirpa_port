export default function About() {
  return (
    <section id="about" className="section">
      <div className="container about">
        <div className="about__portrait">
          <div className="about__frame" aria-hidden="true" />
          <img src="/images/owner.png" alt="Owner of GuruKirpa Collection" loading="lazy" width="632" height="787" />
        </div>
        <div className="about__copy">
          <p className="eyebrow">About the Shop</p>
          <h2>Welcome to GuruKirpa Collection</h2>
          <p>
            Welcome to GuruKirpa Collection, your destination for beautiful ladies’ suits, elegant ethnic wear, and
            stylish winter fashion. Discover thoughtfully selected designs for everyday wear, festive occasions, and
            special moments. Visit us to explore our latest collection.
          </p>
          <div className="story">
            <h3>Our Story</h3>
            <p>
              Based in Noorpur, we bring together traditional suits, graceful ethnic styles and cozy winter pieces,
              so you can find something you love without going far. Come in, take your time, and let us help you
              pick the perfect look.
            </p>
          </div>
          <a className="btn btn--primary" href="#location">
            Visit the Shop
          </a>
        </div>
      </div>
    </section>
  )
}
