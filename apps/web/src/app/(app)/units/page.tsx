import { Suspense } from 'react'
import { PageBody } from '@/components/shell/page-header'
import { LoadingRows } from '@/components/states/states'
import { UnitsView } from '@/components/units/units-view'
import { pageTitle } from '@/lib/server/i18n'
import { enterSite } from '@/lib/server/session'
import { currentKeys } from '@/lib/server/ui-context'

export const generateMetadata = pageTitle('Unit')

export default async function UnitsPage() {
  await enterSite()
  const keys = await currentKeys()
  return (
    <Suspense
      fallback={
        <PageBody>
          <LoadingRows rows={8} />
        </PageBody>
      }
    >
      <UnitsView canProduction={keys.includes('production')} canFuel={keys.includes('fuel')} />
    </Suspense>
  )
}
