import { canAccess } from '@fms/domain'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ cookie: 'fms_session=abc', 'accept-language': 'en' }),
}))

const { accessMapOf } = await import('./ui-context')
const { serverGet } = await import('./fms-api')

describe('accessMapOf', () => {
  it('kunci dari fms-be jadi peta satu role; kunci lain dan role lain ditolak', () => {
    const map = accessMapOf({
      user: { id: 'u1', name: 'Rizky', role: 'dispatcher', baseRole: 'dispatcher', roleName: 'Dispatcher' },
      access: ['live', 'dispatch'],
      home: '/dispatch',
    })
    expect(canAccess(map, 'dispatcher', 'dispatch')).toBe(true)
    expect(canAccess(map, 'dispatcher', 'access')).toBe(false)
    expect(canAccess(map, 'admin', 'live')).toBe(false)
    expect(map.dispatcher?.homeKey).toBe('dispatch')
  })
})

describe('serverGet', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('meneruskan cookie dan bahasa, balikan data', async () => {
    vi.stubEnv('FMS_API_URL', 'http://be.test')
    const fetchMock = vi.fn(async () => Response.json({ data: [{ id: 'DT-101' }] }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(serverGet('/api/units')).resolves.toEqual([{ id: 'DT-101' }])
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('http://be.test/api/units')
    expect(init.headers).toEqual({ cookie: 'fms_session=abc', 'accept-language': 'en' })
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('fms-be menjawab 500: throw (halaman error tampil, bukan halaman kosong)', async () => {
    vi.stubEnv('FMS_API_URL', 'http://be.test')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('x', { status: 500 })),
    )
    await expect(serverGet('/api/units')).rejects.toThrow('HTTP 500')
  })
})
