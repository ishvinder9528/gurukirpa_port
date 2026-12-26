import SitePhoto from './SitePhoto.jsx'
import { useCategories } from '../lib/site.js'

export default function CategoryImage({ category, large = false, ...rest }) {
  const { ready } = useCategories()
  return ready ? <SitePhoto path={category.photo} small={!large} {...rest} /> : null
}
