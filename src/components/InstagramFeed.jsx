import { useEffect, useState } from 'react'
import { Instagram, Play, ExternalLink } from 'lucide-react'
import { SHOP } from '../data.js'

function Post({ post }) {
  const [broken, setBroken] = useState(!post.image)
  return (
    <a className="ig__post" href={post.url} target="_blank" rel="noopener noreferrer">
      {!broken ? (
        <img
          src={post.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
        />
      ) : (
        <div className="ig__ph">
          <span className="ig__caption">{post.caption}</span>
          <span className="ig__open">View on Instagram</span>
        </div>
      )}
      {post.type === 'video' && (
        <span className="ig__badge" aria-hidden="true">
          <Play size={14} fill="currentColor" />
        </span>
      )}
      {!broken && (
        <span className="ig__hover">
          <ExternalLink size={18} aria-hidden="true" />
          <span>{post.caption || 'View on Instagram'}</span>
        </span>
      )}
    </a>
  )
}

export default function InstagramFeed() {
  const [state, setState] = useState({ status: 'loading', posts: [] })

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    fetch('/api/instagram', { signal: controller.signal, cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data) => {
        if (!isMounted) return

        const posts = (data.posts || []).slice(0, 5)
        setState((prev) =>
          prev.status === 'ok' && prev.posts.map((p) => p.id).join() === posts.map((p) => p.id).join()
            ? prev
            : { status: 'ok', posts },
        )
      })
      .catch((e) => {
        if (!isMounted || e.name === 'AbortError') return
        setState((prev) => (prev.status === 'ok' ? prev : { status: 'error', posts: [] }))
      })

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [])

  const failed = state.status === 'error' || (state.status === 'ok' && state.posts.length === 0)

  return (
    <section id="instagram" className="section">
      <div className="container">
        <div className="section__head">
          <h2>New in, on Instagram</h2>
          <a className="btn btn--line" href={SHOP.instagram} target="_blank" rel="noopener noreferrer">
            <Instagram size={18} aria-hidden="true" /> Follow @gurukirpa.13
          </a>
        </div>

        {state.status === 'loading' && (
          <div className="ig__grid" role="status" aria-label="Loading Instagram posts">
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

        {failed && <p>We couldn’t load the posts here. You can see the newest pieces on our Instagram page.</p>}
      </div>
    </section>
  )
}
