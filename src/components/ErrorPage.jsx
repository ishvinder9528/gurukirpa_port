import { SHOP, waLink } from '../data.js'

// Also shown when a page file can't be downloaded, for example on a weak connection.
export default function ErrorPage() {
  return (
    <main className="page">
      <div className="container empty">
        <h1>This page didn’t load</h1>
        <p>Check your connection and try again, or message {SHOP.name} on WhatsApp.</p>
        <div className="actions">
          <button className="btn btn--rani" onClick={() => window.location.reload()}>
            Try again
          </button>
          <a className="btn btn--line" href={waLink()} target="_blank" rel="noopener noreferrer">
            WhatsApp us
          </a>
        </div>
      </div>
    </main>
  )
}
