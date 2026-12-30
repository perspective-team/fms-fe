// Penjaga: tiap pintu masuk halaman memasang site. Tanpa itu `ui-context.ts` diam-diam memakai profil dan zona bawaan.
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
const { accountLinks } = await import('./session')
const { account } = await import('./test-context')

const SRC = fileURLToPath(new URL('../../', import.meta.url))

function files(dir: string): string[] {
  return readdirSync(SRC + dir, { recursive: true, encoding: 'utf8' })
    .map((f) => `${dir}/${f}`)
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
}
const read = (f: string) => readFileSync(SRC + f, 'utf8')

/** Modul server yang tidak membaca site. */
const NO_SITE = new Set(['@/lib/server/i18n', '@/lib/server/env', '@/lib/server/brand'])

/** Modul yang diimpor nilainya, bukan cuma tipenya. */
function valueImports(src: string): string[] {
  const statics = [...src.matchAll(/^import\s+(?!type\s)[^'"]*?from\s+'([^']+)'/gm)]
  const dynamics = [...src.matchAll(/await import\('([^']+)'\)/g)]
  return [...statics, ...dynamics].map((m) => m[1] ?? '')
}

const needsSite = (mod: string) =>
  (mod.startsWith('@/lib/server/') && !NO_SITE.has(mod)) ||
  mod === '@fms/shared/config' ||
  mod === '@fms/shared/master'

describe('pintu masuk memasang site', () => {
  /** Halaman tanpa site: cuma membaca akun dan merek. */
  const WITHOUT_SITE = [
    'app/(core)/layout.tsx',
    'app/(core)/sites/page.tsx',
    'app/(core)/users/page.tsx',
    'app/login/page.tsx',
    'app/manifest.ts',
    'app/page.tsx',
    'app/password/page.tsx',
    'app/tv/page.tsx',
  ]

  it('tiap server component yang membaca data site memanggil enterSite() atau applyRequestSite()', () => {
    const comps = [...files('app'), ...files('components')].filter((f) =>
      valueImports(read(f)).some(needsSite),
    )
    expect(comps).toContain('app/(app)/layout.tsx')
    expect(comps.filter((f) => !/(?:applyRequest|enter)Site\(/.test(read(f))).sort()).toEqual(WITHOUT_SITE)
  })

  it('di app/(app) selalu enterSite(): applyRequestSite() tidak mengecek akses akun', () => {
    expect(files('app/(app)').filter((f) => read(f).includes('applyRequestSite('))).toEqual([])
  })

  it('tiap layout dan halaman di app/(core) mengecek akunnya sendiri lewat pageAccount()', () => {
    const own = files('app/(core)').filter((f) => /\/(?:page|layout)\.tsx$/.test(f))
    expect(own).toContain('app/(core)/users/page.tsx')
    expect(own.filter((f) => !read(f).includes('await pageAccount()'))).toEqual([])
  })
})

it('accountLinks: menu Pengguna cuma untuk role global atau admin di satu site', () => {
  const at = (roleId: string) => account({ sites: [{ id: 'wbn', name: 'WBN', roleId }] })
  expect(accountLinks(at('admin'))).toEqual({ sites: false, users: true })
  expect(accountLinks(at('dispatcher'))).toEqual({ sites: false, users: false })
  expect(accountLinks(account({ globalRole: 'owner' }, 'wbn'))).toEqual({ sites: true, users: true })
})
