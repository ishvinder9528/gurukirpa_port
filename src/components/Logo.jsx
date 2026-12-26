// Replace public/images/logo.png to change the picture.
export default function Logo({ picture = true }) {
  return (
    <span className="logo">
      {picture && <img src="/images/logo.png" alt="" width="348" height="314" />}
      <span className="logo__text">
        GuruKirpa <small>Collection</small>
      </span>
    </span>
  )
}
