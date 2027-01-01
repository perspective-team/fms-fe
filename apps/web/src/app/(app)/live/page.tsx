import { UNIT_ID_RE as UNIT_ID } from '@fms/shared'
import { LiveView } from '@/components/live/live-view'
import { localized } from '@/lib/i18n'
import { pageTitle } from '@/lib/server/i18n'
import { enterSite } from '@/lib/server/session'
import { currentKeys } from '@/lib/server/ui-context'

export const generateMetadata = localized(localized(pageTitle('Site Monitor')))

export default async function LivePage({ searchParams }: { searchParams: Promise<{ unit?: string }> }) {
  const { ctx } = await enterSite()
  const { unit } = await searchParams
  const keys = await currentKeys()
  return (
    <LiveView
      initialUnit={unit && UNIT_ID.test(unit) ? unit : null}
      split={ctx.hasHaulGroups}
      canUnits={keys.includes('units')}
      access={{
        dispatch: keys.includes('dispatch'),
        cutover: keys.includes('cutover'),
        maintenance: keys.includes('maintenance'),
      }}
    />
  )
}
