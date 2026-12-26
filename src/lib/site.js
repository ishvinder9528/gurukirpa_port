import { createRemoteStore } from './remoteStore.js'
import { cleanCategories, toGroups } from './categoryList.js'
import { cleanSite } from './siteContent.js'

const site = createRemoteStore({
  cache: 'gk-site',
  query: 'site_content?select=content',
  read: ([row]) => row?.content ?? {},
  clean: cleanSite,
})
const categories = createRemoteStore({
  cache: 'gk-categories',
  query: 'categories?select=slug,name,group_title,description,tag,image_path,visible&visible=is.true&order=sort',
  read: (rows) => rows,
  clean: (rows) => {
    const list = cleanCategories(rows)
    return { categories: list, groups: toGroups(list) }
  },
})

export const previewSite = site.preview
export const previewCategories = categories.preview

export function useSite() {
  const { value, ready } = site.use()
  return { site: value, ready }
}

export function useCategories() {
  const { value, ready } = categories.use()
  return { ...value, ready }
}
