import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { SHOP } from '../data.js'

const setAttr = (selector, name, value) => document.head.querySelector(selector)?.setAttribute(name, value)

export function usePageMeta(title, description, { noindex = false } = {}) {
  const { pathname } = useLocation()

  useEffect(() => {
    const fullTitle = `${title} | ${SHOP.name}`
    const url = SHOP.url + pathname
    document.title = fullTitle
    setAttr('meta[name="description"]', 'content', description)
    setAttr('meta[name="robots"]', 'content', noindex ? 'noindex' : 'index, follow')
    setAttr('link[rel="canonical"]', 'href', url)
    setAttr('meta[property="og:title"]', 'content', fullTitle)
    setAttr('meta[property="og:description"]', 'content', description)
    setAttr('meta[property="og:url"]', 'content', url)
  }, [title, description, noindex, pathname])
}
