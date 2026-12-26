import { BreakdownBoard } from '@/components/breakdowns/breakdown-board'
import { pageTitle } from '@/lib/server/i18n'

export const generateMetadata = pageTitle('Breakdown')

export default function MaintenancePage() {
  return <BreakdownBoard />
}
