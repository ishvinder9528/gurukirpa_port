// To change the picture, replace public/images/logo.webp (website) and logo.png (emails).
export default function Logo({ picture = true }) {
  return (
    <span className="logo">
      {picture && <img src="/images/logo.webp" alt="" width="348" height="314" />}
      <span className="logo__text">
        GuruKirpa <small>Collection</small>
      </span>
    </span>
  )
}
