import AnnouncementBar from './layout/AnnouncementBar.jsx'
import SiteHeader from './layout/SiteHeader.jsx'
import MobileDock from './layout/MobileDock.jsx'
import { useSite } from '../api/SiteContext.jsx'

export default function Navbar() {
  const { site } = useSite()
  const messages = site?.announcement?.messages || []
  const intervalMs = site?.announcement?.intervalMs || 4500
  return (
    <>
      <AnnouncementBar messages={messages} intervalMs={intervalMs} />
      <SiteHeader />
      <MobileDock />
    </>
  )
}
