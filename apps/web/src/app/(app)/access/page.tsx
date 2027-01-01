import { AccessView } from '@/components/access/access-view'
import { SettingsNav } from '@/components/settings/settings-nav'
import { localized } from '@/lib/i18n'
import { pageTitle } from '@/lib/server/i18n'
import { enterSite } from '@/lib/server/session'

export const generateMetadata = localized(localized(pageTitle('Hak akses')))

export default async function AccessPage() {
  await enterSite()
  return <AccessView nav={<SettingsNav />} />
}
