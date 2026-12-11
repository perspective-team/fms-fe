import { canAccess, siteTimeZone } from '@fms/domain'
import { loadSiteConfig } from '@fms/shared/config'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { AlertToaster } from '@/components/alerts/alert-toaster'
import { DemoPanel } from '@/components/demo/demo-panel'
import { TourRunner } from '@/components/demo/tour-runner'
import { AccessWatcher } from '@/components/shell/access-watcher'
import { DisplayTimeZoneSync } from '@/components/shell/display-tz-sync'
import { Rail } from '@/components/shell/rail'
import { ShiftScheduleSync } from '@/components/shell/shift-schedule-sync'
import { TopBar } from '@/components/shell/topbar'
import { ConfirmHost } from '@/components/ui/confirm-dialog'
import { LiveConnector } from '@/lib/live/connector'
import { menuFor } from '@/lib/nav'
import { env } from '@/lib/server/env'
import { accessMapOf, uiContext } from '@/lib/server/ui-context'

export const dynamic = 'force-dynamic'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // profil site, zona, jadwal shift (sudah dipotong fms-be ke versi yang berlaku) dan sesi dalam satu panggilan
  const ctx = await uiContext()
  const session = ctx.session
  if (!session) redirect('/login')
  const user = { userId: session.user.id, name: session.user.name, role: session.user.role }
  const access = accessMapOf(session)
  const items = menuFor(access, user.role)
  const tz = ctx.displayTimeZone
  const cfg = loadSiteConfig()
  const scheduleWire = ctx.shiftSchedule.versions

  return (
    <div className="flex h-dvh flex-col overflow-hidden print:block print:h-auto print:overflow-visible">
      <DisplayTimeZoneSync tz={tz} siteTz={siteTimeZone()} />
      <LiveConnector />
      <Suspense fallback={null}>
        <AccessWatcher
          userId={user.userId}
          menuKeys={items.map((i) => i.key)}
          homeHref={session.home ?? '/live'}
        />
      </Suspense>
      <AlertToaster />
      <ConfirmHost />
      {env().DEMO_PANEL_ENABLED ? (
        <>
          <DemoPanel />
          <TourRunner />
        </>
      ) : null}
      <ShiftScheduleSync initial={scheduleWire} />
      <TopBar
        user={{ name: user.name, role: user.role }}
        siteName={cfg.site.name}
        canSetWeather={canAccess(access, user.role, 'dispatch')}
        menuKeys={items.map((i) => i.key)}
      />
      <div className="flex min-h-0 flex-1 print:block">
        <Rail items={items} />
        <main id="main" className="relative min-w-0 flex-1 overflow-y-auto print:overflow-visible">
          {children}
        </main>
      </div>
    </div>
  )
}
