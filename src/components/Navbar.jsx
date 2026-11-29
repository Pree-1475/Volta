import AnnouncementBar from './layout/AnnouncementBar.jsx'
import SiteHeader from './layout/SiteHeader.jsx'
import MobileDock from './layout/MobileDock.jsx'
import { announcements, ANNOUNCEMENT_INTERVAL_MS } from '../data/home/announcements.js'

// Site-wide top stack: announcement bar + header. The previous floating pill navbar is kept in NavbarLegacy.jsx.
export default function Navbar() {
  return (
    <>
      <AnnouncementBar messages={announcements} intervalMs={ANNOUNCEMENT_INTERVAL_MS} />
      <SiteHeader />
      <MobileDock />
    </>
  )
}
