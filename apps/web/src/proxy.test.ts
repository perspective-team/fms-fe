// Aturan alamat per site. Yang dites: keputusan proxy (rewrite, 307, 404) dan header `x-fms-site` yang diteruskan.
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { UiAccount } from '@/lib/server/ui-context'

vi.mock('server-only', () => ({}))
vi.mock('next/headers', () => ({ headers: vi.fn(), cookies: vi.fn() }))
const { account, fakeBackend } = await import('@/lib/server/test-context')
const { config, proxy } = await import('./proxy')

const state: { account: UiAccount | null; legacyTabletSite: string | null } = {
  account: null,
  legacyTabletSite: null,
}
let backend = fakeBackend(state)
let cookie = 'fms_session=abc'

type Init = { headers?: Record<string, string> }
const go = (path: string, init: Init = {}) =>
  proxy(
    new NextRequest(`http://x${path}`, {
      headers: { ...init.headers, cookie: [cookie, init.headers?.cookie].filter(Boolean).join('; ') },
    }),
  )
const grant = (...ids: string[]) => {
  state.account = account({}, ...ids)
}
/** Header `x-fms-site` yang sampai ke route (null = dibuang). */
const siteOf = (res: Response) => res.headers.get('x-middleware-request-x-fms-site')
const rewriteOf = (res: Response) => res.headers.get('x-middleware-rewrite')
const facts = async (res: Response) => ({
  status: res.status,
  body: await res.text(),
  headers: [...res.headers].sort(),
})

beforeEach(() => {
  vi.stubEnv('FMS_API_URL', 'http://be.test')
  backend = fakeBackend(state)
  vi.stubGlobal('fetch', backend)
  cookie = 'fms_session=abc'
  state.legacyTabletSite = null
  grant('mbma')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('API ke fms-be', () => {
  it.each([
    ['/mbma/api/units?a=1', 'http://be.test/mbma/api/units?a=1'],
    ['/api/auth/me', 'http://be.test/api/auth/me'],
    ['/api/tablet/state', 'http://be.test/api/tablet/state'],
    ['/mbma/api/auth/me', 'http://be.test/mbma/api/auth/me'],
    ['/mbma/%61pi/units', 'http://be.test/mbma/%61pi/units'],
    ['//evil.com/api/x', 'http://x/login?next='],
  ])('%s', async (path, to) => {
    if (path.startsWith('//')) {
      cookie = ''
      const res = await go(path)
      expect(new URL(res.headers.get('location') as string).origin).toBe('http://x')
      return
    }
    expect(rewriteOf(await go(path))).toBe(to)
    expect(backend).not.toHaveBeenCalled()
  })
})

describe('site di alamat', () => {
  it('/mbma/live: rewrite ke /live, query ikut, header site mbma', async () => {
    const res = await go('/mbma/live?unit=DT-1')
    expect(rewriteOf(res)).toBe('http://x/live?unit=DT-1')
    expect(siteOf(res)).toBe('mbma')
    expect(backend.mock.calls.map(([url]) => url)).toEqual(['http://be.test/mbma/api/ui/context'])
  })

  it.each([
    '/login',
    '/api/auth/me',
    '/live',
    '/',
    '/api/units',
    '/manifest.webmanifest',
    '/tablet',
    '/api/tablet/state',
    '/wbn/live',
    '/wbn/api/units',
    '/xyz/tablet',
    '/mbma/login',
    '/mbma/live',
    '/mbma/tablet',
    '/mbma/api/map/layout',
  ])('x-fms-site kiriman klien dibuang di %s', async (path) => {
    for (const c of ['fms_session=abc', '']) {
      cookie = c
      const res = await go(path, { headers: { 'X-Fms-Site': 'bka', 'x-lain': '1' } })
      expect(siteOf(res), path).not.toBe('bka')
      // diteruskan: daftar header pengganti harus ada, kalau tidak header asli klien tetap dipakai
      if (res.headers.has('x-middleware-next') || rewriteOf(res)) {
        const kept = res.headers.get('x-middleware-override-headers')?.split(',')
        expect(kept).toContain('x-lain')
        expect(kept?.includes('x-fms-site')).toBe(Boolean(rewriteOf(res)?.startsWith('http://x/')))
      }
    }
  })

  it('/wbn/live oleh user MBMA dan /xyz/live: status, body, dan header sama, tanpa rewrite', async () => {
    const denied = await facts(await go('/wbn/live'))
    expect(denied).toEqual(await facts(await go('/xyz/live')))
    expect(denied.headers.map(([k]) => k)).toContain('x-middleware-next')
    expect(denied.headers.map(([k]) => k)).not.toContain('x-middleware-rewrite')
  })

  it('belum login atau akun nonaktif: 307 ke /login, sama untuk site yang tidak ada', async () => {
    const check = async () => {
      for (const s of ['wbn', 'xyz']) {
        const page = await go(`/${s}/live?a=1`)
        expect([page.status, page.headers.get('location')]).toEqual([
          307,
          `http://x/login?next=%2F${s}%2Flive%3Fa%3D1`,
        ])
      }
    }
    cookie = ''
    await check()
    expect(backend).not.toHaveBeenCalled()
    cookie = 'fms_session=abc'
    state.account = null
    await check()
  })

  it('wajib ganti password: semua halaman site 307 /password, /password sendiri tidak ditahan', async () => {
    state.account = account({ mustChangePassword: true })
    for (const p of ['/mbma/live', '/live', '/', '/xyz/live']) {
      const res = await go(p)
      expect([res.status, res.headers.get('location')], p).toEqual([307, 'http://x/password'])
    }
    expect((await go('/password')).headers.get('x-middleware-next')).toBe('1')
  })

  it('/mbma/login: 404', async () => {
    const page = await go('/mbma/login')
    expect([rewriteOf(page), siteOf(page), page.headers.get('x-middleware-next')]).toEqual([null, null, '1'])
  })

  it('tablet: site aktif diteruskan tanpa login, selain itu 404', async () => {
    cookie = ''
    state.account = null
    for (const p of ['/tablet', '/manifest.webmanifest']) {
      const res = await go(`/wbn${p}`)
      expect([rewriteOf(res), siteOf(res)]).toEqual([`http://x${p}`, 'wbn'])
      const none = await go(`/xyz${p}`)
      expect([rewriteOf(none), siteOf(none)]).toEqual([null, null])
    }
    expect((await go('/wbn/tabletx')).status).toBe(307)
  })

  it('fms-be mati atau error selain 404: 503 dengan pesan, bukan 404 atau login', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    for (const reply of [
      async () => new Response('x', { status: 500 }),
      () => Promise.reject(new Error('mati')),
    ]) {
      vi.stubGlobal('fetch', vi.fn(reply))
      const res = await go('/mbma/live')
      expect([res.status, res.headers.get('retry-after')]).toEqual([503, '5'])
      expect(await res.text()).toContain('muat ulang')
    }
    expect(log).toHaveBeenCalledTimes(2)
    log.mockRestore()
  })
})

describe('halaman di dalam site', () => {
  it('softcopy P2H: terbuka tanpa login di site aktif, token yang bentuknya salah tetap harus login', async () => {
    cookie = ''
    const doc = `/p2h-doc/${'A'.repeat(20)}_-`
    const open = await go(`/mbma${doc}`)
    expect([rewriteOf(open), siteOf(open)]).toEqual([`http://x${doc}`, 'mbma'])
    for (const bad of ['/p2h-doc/pendek', `${doc}x`, `${doc}/x`])
      expect((await go(`/mbma${bad}`)).status).toBe(307)
    expect(rewriteOf(await go(`/xyz${doc}`))).toBeNull()
  })

  it('/mbma: 307 ke halaman awal role', async () => {
    for (const p of ['/mbma', '/mbma/']) {
      const res = await go(p)
      expect([res.status, res.headers.get('location')]).toEqual([307, 'http://x/mbma/live'])
    }
  })

  it.each(['/mbma/access', '/mbma/%61ccess', '/mbma/access/x'])(
    '%s tanpa hak: 307 ke halaman awal dengan denied',
    async (p) => {
      expect((await go(p)).headers.get('location')).toBe('http://x/mbma/live?denied=access')
    },
  )

  it('role tanpa menu: 403, tanpa redirect berulang', async () => {
    state.account = account({ sites: [{ id: 'mbma', name: 'MBMA', roleId: 'hilang' }] })
    expect((await go('/mbma')).status).toBe(403)
    expect((await go('/mbma/live')).status).toBe(403)
  })

  it('fms_last_site cuma ditulis untuk halaman menu yang dibuka', async () => {
    const written = async (p: string, init?: Init) => (await go(p, init)).cookies.get('fms_last_site')
    expect(await written('/mbma/live')).toMatchObject({
      value: 'mbma',
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 365 * 24 * 3600,
      secure: false,
    })
    expect(await written('/mbma/live', { headers: { 'x-forwarded-proto': 'https' } })).toMatchObject({
      secure: true,
    })
    for (const p of ['/mbma/access', '/mbma/api/units', '/mbma/tablet', '/mbma/tidak-ada', '/wbn/live'])
      expect(await written(p), p).toBeUndefined()
  })
})

describe('alamat tanpa site', () => {
  const landing = async (path: string, last?: string) => {
    const res = await go(path, last ? { headers: { cookie: `fms_last_site=${last}` } } : undefined)
    return [res.status, res.headers.get('location')]
  }

  it('/live: 307 ke site terakhir kalau masih boleh, selain itu site pertama. Query ikut', async () => {
    grant('mbma', 'wbn')
    expect(await landing('/live?unit=DT-1', 'wbn')).toEqual([307, 'http://x/wbn/live?unit=DT-1'])
    grant('mbma')
    expect(await landing('/live', 'wbn')).toEqual([307, 'http://x/mbma/live'])
    expect(await landing('/live', '//evil.com')).toEqual([307, 'http://x/mbma/live'])
  })

  it('segmen pertama yang bukan id site tidak pernah dibaca sebagai site', async () => {
    expect(await landing('/WBN/live')).toEqual([307, 'http://x/mbma/WBN/live'])
    expect(await landing('/%77bn/live')).toEqual([307, 'http://x/mbma/%77bn/live'])
    for (const p of ['//evil.com', '//evil.com/live', '/%5Cevil.com', '/..//evil.com']) {
      const [, to] = await landing(p)
      expect(new URL(to as string).origin, p).toBe('http://x')
    }
  })

  it('/: dua site atau role global ke /sites walau ada site terakhir, satu site ke site itu', async () => {
    expect(await landing('/', 'wbn')).toEqual([307, 'http://x/mbma'])
    grant('mbma', 'wbn')
    expect(await landing('/', 'wbn')).toEqual([307, 'http://x/sites'])
    state.account = account({ globalRole: 'central_admin' }, 'mbma')
    expect(await landing('/')).toEqual([307, 'http://x/sites'])
  })

  it('akun tanpa site: ke /sites, dan /sites tidak dialihkan lagi', async () => {
    grant()
    for (const p of ['/', '/live']) expect(await landing(p), p).toEqual([307, 'http://x/sites'])
    expect((await go('/sites')).headers.get('x-middleware-next')).toBe('1')
  })

  it('belum login: ke /login, next cuma kalau ada halamannya', async () => {
    cookie = ''
    expect(await landing('/')).toEqual([307, 'http://x/login'])
    expect(await landing('/alerts?id=3')).toEqual([307, 'http://x/login?next=%2Falerts%3Fid%3D3'])
  })

  it('/tablet: 404 tanpa site lama, terisi mbma ke /mbma/tablet', async () => {
    cookie = ''
    const page = await go('/tablet')
    expect([page.headers.get('x-middleware-next'), siteOf(page)]).toEqual(['1', null])
    state.legacyTabletSite = 'mbma'
    expect(await landing('/tablet?a=1')).toEqual([307, 'http://x/mbma/tablet?a=1'])
  })
})

it('matcher: cuma file statis yang tidak lewat proxy', () => {
  const re = new RegExp(`^${config.matcher[0]}$`)
  for (const p of [
    '/_next/static/a.js',
    '/_next/image',
    '/map/site-meta.json',
    '/brand/a.svg',
    '/media/a.mp4',
  ])
    expect(re.test(p), p).toBe(false)
  for (const p of [
    '/',
    '/manifest.webmanifest',
    '/mbma/map/x',
    '/mbma/favicon.ico',
    '/api/map/layout',
    '/mapx',
  ])
    expect(re.test(p), p).toBe(true)
})
