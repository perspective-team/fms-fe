import { SettingsNav } from '@/components/settings/settings-nav'
import { SettingsView } from '@/components/settings/settings-view'
import { localized } from '@/lib/i18n'
import { env } from '@/lib/server/env'
import { pageTitle } from '@/lib/server/i18n'
import { uiContext } from '@/lib/server/ui-context'

export const generateMetadata = localized(localized(pageTitle('Pengaturan')))

export default async function SettingsPage() {
  const user = (await uiContext()).session?.user
  return (
    <SettingsView
      nav={<SettingsNav />}
      demo={env().DEMO_PANEL_ENABLED}
      developer={user?.role === 'developer'}
    />
  )
}
