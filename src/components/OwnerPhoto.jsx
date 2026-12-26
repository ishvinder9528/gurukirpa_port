import SitePhoto from './SitePhoto.jsx'
import { useSite } from '../lib/site.js'

export default function OwnerPhoto() {
  const { site, ready } = useSite()
  const cutOut = site.owner === '/images/owner.webp'
  return (
    <div className={`portrait ${cutOut ? 'portrait--cut-out' : ''}`}>
      {ready && <SitePhoto path={site.owner} alt="Owner of GuruKirpa Collection" />}
    </div>
  )
}
