import { SitesView } from '@/components/sites/sites-view'
import { localized } from '@/lib/i18n'
import { applyRequestLocale, pageTitle } from '@/lib/server/i18n'
import { pageAccount } from '@/lib/server/session'

export const generateMetadata = localized(localized(pageTitle('Semua site')))

export default async function SitesPage() {
  await applyRequestLocale()
  await pageAccount()
  return <SitesView />
}
