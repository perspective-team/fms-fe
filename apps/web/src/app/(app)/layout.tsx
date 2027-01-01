import { canAccess, isReadOnlyRole, siteTimeZone } from '@fms/domain'
import { Suspense } from 'react'
import { AlertToaster } from '@/components/alerts/alert-toaster'
import { DemoPanel } from '@/components/demo/demo-panel'
import { TourRunner } from '@/components/demo/tour-runner'
import { AccessWatcher } from '@/components/shell/access-watcher'
import { Rail } from '@/components/shell/rail'
import { ShiftScheduleSync } from '@/components/shell/shift-schedule-sync'
import { SiteTimeZoneSync } from '@/components/shell/site-tz-sync'
import { TopBar } from '@/components/shell/topbar'
import { ConfirmHost } from '@/components/ui/confirm-dialog'
import { roleLabel } from '@/lib/access-text'
import { LiveConnector } from '@/lib/live/connector'
import { menuFor } from '@/lib/nav'
import { ReadOnlyProvider } from '@/lib/read-only'
import { env } from '@/lib/server/env'
import { applyRequestLocale } from '@/lib/server/i18n'
import { accountLinks, enterSite } from '@/lib/server/session'
import { accessMapOf } from '@/lib/server/ui-context'

export const dynamic = 'force-dynamic'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { siteId, user, session, account, ctx } = await enterSite()
  // layout induk bisa dilewati saat pindah halaman, bahasa nama role dipasang di sini juga
  await applyRequestLocale()
  const access = accessMapOf(session)
  const readOnly = isReadOnlyRole(user.role)
  const items = menuFor(access, user.role)
  const links = accountLinks(account)
  // sudah dipotong fms-be ke versi yang berlaku
  const scheduleWire = ctx.shiftSchedule.versions

  return (
    <ReadOnlyProvider value={readOnly}>
      <div className="flex h-dvh flex-col overflow-hidden print:block print:h-auto print:overflow-visible">
        <SiteTimeZoneSync siteTz={siteTimeZone()} />
        <LiveConnector role={user.role} />
        <Suspense fallback={null}>
          <AccessWatcher
            siteId={siteId}
            userId={user.id}
            menuKeys={items.map((i) => i.key)}
            homeHref={session.home ?? '/live'}
          />
        </Suspense>
        <AlertToaster />
        <ConfirmHost />
        {env().DEMO_PANEL_ENABLED && !readOnly ? (
          <>
            <DemoPanel />
            <TourRunner />
          </>
        ) : null}
        <ShiftScheduleSync initial={scheduleWire} />
        <TopBar
          user={{ name: user.name, roleName: roleLabel(user.role, user.roleName) }}
          siteId={siteId}
          sites={account.sites.map(({ id, name }) => ({ id, name }))}
          links={links}
          canSetWeather={!readOnly && canAccess(access, user.role, 'dispatch')}
          menuKeys={items.map((i) => i.key)}
        />
        <div className="flex min-h-0 flex-1 print:block">
          <Rail items={items} users={links.users} />
          <main id="main" className="relative min-w-0 flex-1 overflow-y-auto print:overflow-visible">
            {children}
          </main>
        </div>
      </div>
    </ReadOnlyProvider>
  )
}
