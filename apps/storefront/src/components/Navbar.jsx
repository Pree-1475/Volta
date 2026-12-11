import { useEffect } from 'react'
import AnnouncementBar from './layout/AnnouncementBar.jsx'
import SiteHeader from './layout/SiteHeader.jsx'
import MobileDock from './layout/MobileDock.jsx'
import { useSite } from '../api/SiteContext.jsx'

export default function Navbar() {
  const { site } = useSite()
  const { enabled = false, messages = [], intervalMs = 4000 } = site?.announcement || {}
  const show = enabled && messages.length > 0
  // The hero is sized against the bar's height, so collapse it when the bar is hidden.
  useEffect(() => { document.documentElement.style.setProperty('--announce-h', show ? '' : '0px') }, [show])
  return (
    <>
      {show && <AnnouncementBar messages={messages} intervalMs={intervalMs} />}
      <SiteHeader />
      <MobileDock />
    </>
  )
}
