import { siteTimeZone } from '@fms/domain'
import type { Metadata, Viewport } from 'next'
import { DisplayTimeZoneSync } from '@/components/shell/display-tz-sync'
import { TabletApp } from '@/components/tablet/tablet-app'
import { ConfirmHost } from '@/components/ui/confirm-dialog'
import { translate } from '@/lib/i18n'
import { requestLocale } from '@/lib/server/i18n'
import { uiContext } from '@/lib/server/ui-context'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return { title: translate(await requestLocale(), 'Tablet operator'), manifest: '/manifest.webmanifest' }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default async function TabletPage() {
  // profil site, zona waktu, dan jadwal shift terpasang dari konteks fms-be
  const ctx = await uiContext()
  return (
    <>
      <DisplayTimeZoneSync tz={ctx.displayTimeZone} siteTz={siteTimeZone()} />
      <TabletApp />
      <ConfirmHost />
    </>
  )
}
