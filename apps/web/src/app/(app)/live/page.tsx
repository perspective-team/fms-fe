import { UNIT_ID_RE as UNIT_ID } from '@fms/shared'
import { LiveView } from '@/components/live/live-view'
import { localized } from '@/lib/i18n'
import { pageTitle } from '@/lib/server/i18n'
import { currentKeys } from '@/lib/server/ui-context'

export const generateMetadata = localized(localized(pageTitle('Peta Live')))

export default async function LivePage({ searchParams }: { searchParams: Promise<{ unit?: string }> }) {
  const { unit } = await searchParams
  const canUnits = (await currentKeys()).includes('units')
  return <LiveView initialUnit={unit && UNIT_ID.test(unit) ? unit : null} canUnits={canUnits} />
}
