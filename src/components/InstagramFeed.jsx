import { useEffect, useState } from 'react'
import { Instagram, Play, ExternalLink } from 'lucide-react'
import { SHOP } from '../data.js'

function Post({ post }) {
  const [broken, setBroken] = useState(!post.image)
  return (
    <a
      className="ig__post"
      href={post.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={post.caption ? `Open Instagram post: ${post.caption}` : 'Open Instagram post'}
    >
      {!broken ? (
        <img
          src={post.image}
          alt={post.caption || 'GuruKirpa Collection Instagram post'}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
        />
      ) : (
        <div className="ig__ph">
          <Instagram size={34} strokeWidth={1.4} />
          <span>View on Instagram</span>
        </div>
      )}
      {post.type === 'video' && (
        <span className="ig__badge" aria-hidden="true">
          <Play size={14} fill="currentColor" />
        </span>
      )}
      <span className="ig__hover">
        <ExternalLink size={18} />
        <span>{post.caption}</span>
      </span>
    </a>
  )
}

export default function InstagramFeed() {
  const [state, setState] = useState({ status: 'loading', posts: [] })

  // Near real-time: load on mount, re-check every 60s, and again when the visitor returns to the tab.
  useEffect(() => {
    let ctrl
    const load = () => {
      ctrl?.abort()
      ctrl = new AbortController()
      fetch('/api/instagram', { signal: ctrl.signal, cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((data) => {
          const posts = (data.posts || []).slice(0, 5)
          // Only update state if the post list actually changed (avoids image flicker).
          setState((prev) =>
            prev.status === 'ok' && prev.posts.map((p) => p.id).join() === posts.map((p) => p.id).join()
              ? prev
              : { status: 'ok', posts },
          )
        })
        // Keep showing the last good posts if a refresh fails; only show fallback on first load.
        .catch((e) => e.name !== 'AbortError' && setState((prev) => (prev.status === 'ok' ? prev : { status: 'error', posts: [] })))
    }
    load()
    const timer = setInterval(load, 60 * 1000)
    const onVisible = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      ctrl?.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  
  return (
    <section id="instagram" className="section section--cream">
      <div className="container">
        <header className="section__head">
          <p className="eyebrow">
            <Instagram size={16} /> @gurukirpa.13
          </p>
          <h2>Follow Our Latest Collection</h2>
          <p className="muted">Discover our newest styles, designs, and fashion updates.</p>
        </header>

        {state.status === 'loading' && (
          <div className="ig__grid" aria-busy="true">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="ig__post ig__skeleton" />
            ))}
          </div>
        )}

        {state.status === 'ok' && state.posts.length > 0 && (
          <div className="ig__grid">
            {state.posts.map((p) => (
              <Post key={p.id} post={p} />
            ))}
          </div>
        )}

        {(state.status === 'error' || (state.status === 'ok' && state.posts.length === 0)) && (
          <div className="ig__fallback">
            <Instagram size={36} strokeWidth={1.4} />
            <p>Our latest posts are on Instagram. Tap below to see the newest collection.</p>
          </div>
        )}

        <div className="center">
          <a className="btn btn--primary" href={SHOP.instagram} target="_blank" rel="noopener noreferrer">
            <Instagram size={18} /> Follow Us on Instagram
          </a>
        </div>
      </div>
    </section>
  )
}
