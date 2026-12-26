import { previewProduct } from './api.js'
import { previewCategories, previewSite } from './site.js'

// The admin shows shop pages in a frame and sends them unsaved changes. Only our own admin pages can do this.
export const isPreview = window.parent !== window && new URLSearchParams(window.location.search).has('preview')

// scrollIntoView would also move the admin page around the frame.
function scrollToPart(id) {
  // The banners come after the New Year part.
  const part = (id === 'main' && document.querySelector('.hero')) || document.getElementById(id)
  const header = document.querySelector('.nav')?.offsetHeight ?? 0
  if (part) window.scrollTo(0, part.id === 'main' ? 0 : part.getBoundingClientRect().top + window.scrollY - header)
}

// On phones the categories are a sideways list: bring the one being edited into view.
function showCategory(slug) {
  const item = document.querySelector(`[data-category="${CSS.escape(slug)}"]`)
  if (item) item.parentElement.scrollLeft = item.offsetLeft - item.parentElement.offsetLeft - 20
}

export function startPreview() {
  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin || event.source !== window.parent) return
    const { type, site, categories, product, show } = event.data ?? {}
    if (type !== 'preview') return
    if (site) previewSite(site)
    if (categories) previewCategories(categories)
    if (product) previewProduct(product)
    if (show?.id)
      setTimeout(() => {
        scrollToPart(show.id)
        if (show.category) showCategory(show.category)
      }, 60)
    if (show) window.dispatchEvent(new CustomEvent('preview-show', { detail: show }))
  })
  // It is only for looking: links and orders do nothing.
  const block = (event) => {
    if (event.type !== 'submit' && !event.target.closest('a, .btn, .heart, .nav__icon')) return
    event.preventDefault()
    event.stopPropagation()
  }
  document.addEventListener('click', block, true)
  document.addEventListener('submit', block, true)
  window.parent.postMessage({ type: 'preview-ready' }, window.location.origin)
}
