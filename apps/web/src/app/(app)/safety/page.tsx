import { SafetyView } from '@/components/reports/safety-view'
import { pageTitle } from '@/lib/server/i18n'

export const generateMetadata = pageTitle('Safety')

export default function Page() {
  return <SafetyView />
}
