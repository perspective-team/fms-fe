/** Khusus tes: fms-be tiruan yang cuma menjawab `GET /api/ui/context` dan `GET /<site>/api/ui/context`. */
import { ACCESS_KEYS, type AccessMap, accessMapFromSeed, type RoleId } from '@fms/shared'
import { masterFiles } from '@fms/shared/master'
import { vi } from 'vitest'
import { homeFor } from '@/lib/nav'
import type { UiAccount, UiGlobal, UiSite } from './ui-context'

const SITES = ['mbma', 'wbn', 'bka']

export const account = (over: Partial<UiAccount> = {}, ...sites: string[]): UiAccount => ({
  id: 'u1',
  name: 'Uji',
  globalRole: null,
  mustChangePassword: false,
  sites: sites.map((id) => ({ id, name: id.toUpperCase(), roleId: 'dispatcher' })),
  ...over,
})

export function fakeBackend(state: { account: UiAccount | null; legacyTabletSite?: string | null }) {
  return vi.fn(async (url: string, _init?: RequestInit) => {
    const { pathname } = new URL(url)
    const global: UiGlobal = {
      brand: 'btp',
      legacyTabletSite: state.legacyTabletSite ?? null,
      quickLogin: null,
      account: state.account,
    }
    if (pathname === '/api/ui/context') return Response.json({ data: global })
    const id = /^\/([a-z0-9]+)\/api\/ui\/context$/.exec(pathname)?.[1]
    if (!id || !SITES.includes(id)) return Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    const grant = state.account?.mustChangePassword ? null : state.account?.sites.find((s) => s.id === id)
    return Response.json({ data: { ...global, ...siteContext(id, grant?.roleId ?? null) } })
  })
}

function siteContext(id: string, role: RoleId | null): UiSite {
  const map: AccessMap = accessMapFromSeed(masterFiles.users().role_access)
  const entry = role ? map[role] : undefined
  return {
    site: { id, name: id.toUpperCase() },
    profile: id,
    siteTimeZone: id === 'wbn' ? 'Asia/Jayapura' : 'Asia/Makassar',
    shiftSchedule: { versions: [] },
    hasHaulGroups: false,
    session:
      role === null
        ? null
        : {
            user: { id: 'u1', name: 'Uji', role, baseRole: 'dispatcher', roleName: role },
            access: entry ? [...(entry.fullAccess ? ACCESS_KEYS : entry.keys)] : [],
            home: homeFor(map, role),
          },
  }
}
