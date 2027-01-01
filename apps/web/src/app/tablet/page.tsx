import { siteTimeZone } from '@fms/domain'
import type { Metadata, Viewport } from 'next'
import { SiteTimeZoneSync } from '@/components/shell/site-tz-sync'
import { TabletApp } from '@/components/tablet/tablet-app'
import { ConfirmHost } from '@/components/ui/confirm-dialog'
import { translate } from '@/lib/i18n'
import { requestLocale } from '@/lib/server/i18n'
import { applyRequestSite } from '@/lib/server/session'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await applyRequestSite()
  return {
    title: translate(await requestLocale(), 'Tablet operator'),
    manifest: `/${site.id}/manifest.webmanifest`,
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default async function TabletPage() {
  // profil site, zona waktu, dan jadwal shift terpasang dari konteks fms-be
  await applyRequestSite()
  return (
    <>
      <SiteTimeZoneSync siteTz={siteTimeZone()} />
      <TabletApp />
      <ConfirmHost />
    </>
  )
}
