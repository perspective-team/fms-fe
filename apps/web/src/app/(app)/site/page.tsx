import { EditorView } from '@/components/geofences/editor-view'
import { localized } from '@/lib/i18n'
import { pageTitle } from '@/lib/server/i18n'
import { currentKeys } from '@/lib/server/ui-context'

export const generateMetadata = localized(localized(pageTitle('Site Monitoring')))

export default async function SitePage() {
  const keys = await currentKeys()
  return <EditorView readOnly canEdit={keys.includes('site_editor')} />
}
