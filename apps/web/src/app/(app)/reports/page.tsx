import { loadSiteConfig } from '@fms/shared/config'
import { ReportsView } from '@/components/reports/reports-view'
import { localized } from '@/lib/i18n'
import { pageTitle } from '@/lib/server/i18n'
import { enterSite } from '@/lib/server/session'

export const generateMetadata = localized(localized(pageTitle('Laporan')))

export default async function ReportsPage() {
  await enterSite()
  return <ReportsView siteName={loadSiteConfig().site.name} />
}
