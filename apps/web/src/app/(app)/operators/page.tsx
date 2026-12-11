import { OperatorsView } from '@/components/operators/operators-view'
import { pageTitle } from '@/lib/server/i18n'
import { currentKeys } from '@/lib/server/ui-context'

export const generateMetadata = pageTitle('Operator')

export default async function OperatorsPage() {
  const keys = await currentKeys()
  return <OperatorsView canEdit={keys.includes('master')} />
}
