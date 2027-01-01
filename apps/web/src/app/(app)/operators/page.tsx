import { OperatorsView } from '@/components/operators/operators-view'
import { pageTitle } from '@/lib/server/i18n'
import { enterSite } from '@/lib/server/session'
import { currentKeys } from '@/lib/server/ui-context'

export const generateMetadata = pageTitle('Operator')

export default async function OperatorsPage() {
  await enterSite()
  const keys = await currentKeys()
  return <OperatorsView canEdit={keys.includes('master')} />
}
