import { useEffect, useSyncExternalStore } from 'react'
import { get } from './api.js'

// Content the owner edits, loaded once per visit. A copy in the browser makes the next visit instant.
// `read` turns the server's answer into what is kept; `clean` turns that into safe values for the pages.
export function createRemoteStore({ cache, query, read, clean }) {
  let saved = null
  try {
    saved = JSON.parse(localStorage.getItem(cache))
  } catch {
    // No copy: load it.
  }
  // ready is false only on a first visit, until the content arrives. It stops demo photos flashing up.
  let state = { value: clean(saved), ready: saved != null }
  let started = false
  let previewing = false
  const listeners = new Set()
  const update = (raw) => {
    state = { value: clean(raw), ready: true }
    listeners.forEach((listener) => listener())
  }

  async function load() {
    try {
      const raw = read(await get(query))
      if (previewing) return
      try {
        localStorage.setItem(cache, JSON.stringify(raw))
      } catch {
        // Private browsing: it is simply loaded again next time.
      }
      update(raw)
    } catch {
      if (!previewing && !state.ready) update(null)
    }
  }

  const subscribe = (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  return {
    // Used by the live preview in /admin.
    preview(raw) {
      previewing = true
      update(raw)
    },
    use() {
      useEffect(() => {
        if (started || previewing) return
        started = true
        load()
      }, [])
      return useSyncExternalStore(subscribe, () => state)
    },
  }
}
