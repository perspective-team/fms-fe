import { setActiveSiteProfile } from '@fms/shared/config'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

const { brandIcons, brandLite } = await import('./brand')

const context = (profile: string, brand: string) =>
  vi.fn(async () =>
    Response.json({
      data: { profile, siteTimeZone: 'Asia/Makassar', brand, shiftSchedule: { versions: [] }, session: null },
    }),
  )

describe('merek aktif', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    setActiveSiteProfile('bka')
  })

  it('merek dari konteks fms-be (FMS_BRAND lokal diabaikan), URL logo ke fms-be dengan ?v=<merek>', async () => {
    vi.stubEnv('FMS_API_URL', 'http://be.test')
    vi.stubEnv('FMS_BRAND', 'btp')
    vi.stubGlobal('fetch', context('bka', 'enigma'))
    const b = await brandLite()
    expect(b.name).toBe('Enigma')
    expect(b.mark.onDark).toBe('/api/brand/mark-on-dark.svg?v=enigma')
    expect(b.intro?.kind).toBe('enigma')
    expect((await brandIcons()).favicon).toBe('/api/brand/favicon.svg?v=enigma')
  })

  it('fms-be mati: merek tetap ada, layout akar tidak ikut gagal', async () => {
    vi.stubEnv('FMS_API_URL', 'http://be.test')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('ECONNREFUSED')
      }),
    )
    expect((await brandLite()).name).toBe('Beyond The Pit')
  })
})
