import { useSyncExternalStore } from 'react'

// A list kept in the browser's storage and shared between components and tabs.
export function createSavedList(key) {
  const read = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  }

  let list = read()
  const listeners = new Set()
  const notify = () => listeners.forEach((listener) => listener())

  const subscribe = (listener) => {
    const onStorage = (e) => {
      if (e.key !== key && e.key !== null) return
      list = read()
      notify()
    }
    listeners.add(listener)
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', onStorage)
    }
  }

  const set = (next) => {
    list = next
    try {
      localStorage.setItem(key, JSON.stringify(list))
    } catch {
      // Private browsing can block storage; the list still works until the page is closed.
    }
    notify()
  }

  return { get: () => list, set, use: () => useSyncExternalStore(subscribe, () => list) }
}
