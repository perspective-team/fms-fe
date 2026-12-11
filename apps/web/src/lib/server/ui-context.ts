import 'server-only'
import { scheduleFromWire, setDisplayTimeZone, setShiftSchedule, setSiteTimeZone } from '@fms/domain'
import {
  ACCESS_KEYS,
  type AccessKey,
  type AccessMap,
  type Role,
  type ShiftScheduleWire,
  SITE_PROFILES,
} from '@fms/shared'
import { setActiveSiteProfile } from '@fms/shared/config'
import type { Route } from 'next'
import { cache } from 'react'
import { MENU } from '@/lib/nav'
import { serverGet } from './fms-api'

export type UiSession = {
  user: { id: string; name: string; role: Role }
  access: AccessKey[]
  home: Route | null
}

export type UiContext = {
  profile: string
  siteTimeZone: string
  displayTimeZone: string
  shiftSchedule: { versions: ShiftScheduleWire }
  session: UiSession | null
}

/**
 * Konteks layar dari fms-be (`GET /api/ui/context`): profil site, zona waktu, jadwal shift, dan sesi control room
 * dari cookie request ini. Sekali per request (React `cache`). Profil, zona, dan jadwal dipasang ke helper format
 * proses ini supaya SSR sama dengan browser. fms-be mati atau lambat: throw, `app/error.tsx` yang tampil.
 */
export const uiContext = cache(async (): Promise<UiContext> => {
  const ctx = await serverGet<UiContext>('/api/ui/context')
  applyContext(ctx)
  return ctx
})

/** Pasang profil, zona site, zona tampilan, dan jadwal shift ke helper format proses ini. */
export function applyContext(ctx: UiContext): void {
  if ((SITE_PROFILES as readonly string[]).includes(ctx.profile))
    setActiveSiteProfile(ctx.profile as (typeof SITE_PROFILES)[number])
  setSiteTimeZone(ctx.siteTimeZone)
  setShiftSchedule(scheduleFromWire(ctx.shiftSchedule.versions))
  setDisplayTimeZone(ctx.displayTimeZone) // '' = ikut zona site
}

/** Kunci hak akses user yang sedang login, `[]` kalau belum login. */
export async function currentKeys(): Promise<AccessKey[]> {
  return (await uiContext()).session?.access ?? []
}

/**
 * Peta hak akses berisi role user ini saja, untuk helper yang menerima `AccessMap` (`menuFor`, `canAccess`).
 * Kunci sudah difilter fms-be per role, jadi `fullAccess: false` dengan daftar kunci memberi hasil yang sama.
 */
export function accessMapOf(s: UiSession): AccessMap {
  const keys = s.access.filter((k): k is AccessKey => (ACCESS_KEYS as readonly string[]).includes(k))
  const homeKey = MENU.find((m) => m.href === s.home)?.key ?? keys[0] ?? 'live'
  const map: Partial<AccessMap> = { [s.user.role]: { fullAccess: false, homeKey, keys } }
  return map as AccessMap // canAccess menganggap role tanpa entri tidak punya akses
}
