import { menuFor } from '@/lib/nav'
import { env } from '@/lib/server/env'
import { applyRequestSite } from '@/lib/server/session'
import { accessMapOf } from '@/lib/server/ui-context'
import { SettingsTabs } from './settings-tabs'

/** Tab Pengaturan sesuai menu yang boleh dibuka role ini (dirender di server, dipakai /settings, /shifts, /access). */
export async function SettingsNav() {
  const { session } = await applyRequestSite()
  if (!session) return null
  const keys = menuFor(accessMapOf(session), session.user.role).map((m) => m.key)
  return <SettingsTabs keys={keys} demo={env().DEMO_PANEL_ENABLED} />
}
