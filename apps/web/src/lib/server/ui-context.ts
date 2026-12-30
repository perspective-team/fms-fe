import 'server-only'
import {
  DEFAULT_SITE_TZ,
  INITIAL_SCHEDULE,
  type ShiftSchedule,
  scheduleFromWire,
  setShiftScheduleResolver,
  setSiteTimeZoneResolver,
} from '@fms/domain'
import {
  ACCESS_KEYS,
  type AccessKey,
  type AccessMap,
  type BuiltinRole,
  DEFAULT_SITE_PROFILE,
  type RoleId,
  type ShiftScheduleWire,
  type SiteProfileId,
  siteProfileIdSchema,
} from '@fms/shared'
import { setSiteProfileResolver } from '@fms/shared/config'
import type { Route } from 'next'
import { cache } from 'react'
import { MENU } from '@/lib/nav'
import { serverGet } from './fms-api'

export type UiAccount = {
  id: string
  name: string
  globalRole: RoleId | null
  mustChangePassword: boolean
  /** site yang boleh dibuka, kosong selama wajib ganti password */
  sites: { id: string; name: string; roleId: RoleId }[]
}

export type UiSession = {
  user: { id: string; name: string; role: RoleId; baseRole: BuiltinRole; roleName: string }
  access: AccessKey[]
  home: Route | null
}

/** Bagian yang tidak tergantung site: `GET /api/ui/context`. */
export type UiGlobal = {
  brand: string
  /** site untuk alamat tablet tanpa awalan (aplikasi Android lama), null = 404 */
  legacyTabletSite: string | null
  /** akun demo di halaman login, null = Masuk cepat dimatikan */
  quickLogin: { users: { id: string; fullName: string; title: string | null }[]; password: string } | null
  account: UiAccount | null
}

/** Tambahan untuk halaman di dalam site: `GET /<site>/api/ui/context`. */
export type UiSite = {
  site: { id: string; name: string }
  profile: string
  siteTimeZone: string
  shiftSchedule: { versions: ShiftScheduleWire }
  /** site membagi hauling internal dan eksternal */
  hasHaulGroups: boolean
  /** null = belum login, wajib ganti password, atau tanpa akses ke site ini */
  session: UiSession | null
}
export type UiContext = UiGlobal & Partial<UiSite>
export type SiteUiContext = UiGlobal & UiSite

type Applied = { profile: SiteProfileId; tz: string; schedule: ShiftSchedule }

// Per request, bukan per proses: dua site dirender bersamaan tidak boleh bertukar zona atau jadwal.
// globalThis: Next bisa memuat modul ini lebih dari sekali dalam satu proses (sama dengan i18n.ts).
const holder = globalThis as typeof globalThis & { __fmsPageSite?: () => { site: Applied | null } }
holder.__fmsPageSite ??= cache((): { site: Applied | null } => ({ site: null }))
const pageSite = holder.__fmsPageSite

setSiteProfileResolver(() => pageSite().site?.profile ?? DEFAULT_SITE_PROFILE)
setSiteTimeZoneResolver(() => pageSite().site?.tz ?? DEFAULT_SITE_TZ)
setShiftScheduleResolver(() => pageSite().site?.schedule ?? INITIAL_SCHEDULE)

/**
 * Konteks layar dari fms-be: merek dan akun, ditambah profil, zona waktu, jadwal shift, dan sesi kalau halamannya di
 * dalam site. Sekali per request (React `cache`), sekaligus dipasang ke helper format untuk request ini saja.
 * fms-be mati atau lambat: throw, `app/error.tsx` yang tampil.
 */
export const uiContext = cache(async (): Promise<UiContext> => {
  const ctx = await serverGet<UiContext>('/api/ui/context')
  if (inSite(ctx)) applyContext(ctx)
  return ctx
})

export function inSite(ctx: UiContext): ctx is SiteUiContext {
  return ctx.site !== undefined
}

/** Pasang profil, zona site, dan jadwal shift ke helper format untuk request ini. */
export function applyContext(ctx: UiSite): void {
  pageSite().site = {
    profile: siteProfileIdSchema.catch(DEFAULT_SITE_PROFILE).parse(ctx.profile),
    tz: ctx.siteTimeZone,
    schedule: scheduleFromWire(ctx.shiftSchedule.versions),
  }
}

/** Kunci hak akses user yang sedang login di site ini, `[]` kalau belum login. */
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
  return { [s.user.role]: { fullAccess: false, homeKey, keys } }
}
