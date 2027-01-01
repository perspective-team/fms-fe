// Halaman dipanggil tanpa proxy dan tanpa layout: Next bisa melewati layout kalau klien mengaku sudah memilikinya.
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { UiAccount } from '@/lib/server/ui-context'

vi.mock('server-only', () => ({}))
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-fms-site': 'wbn', cookie: 'fms_session=abc' }),
  cookies: async () => ({ get: () => undefined }),
}))
const touched = vi.hoisted(() =>
  vi.fn((): never => {
    throw new Error('data site terbaca sebelum akses dicek')
  }),
)
vi.mock('@fms/shared/config', async (orig) => ({ ...(await orig<object>()), loadSiteConfig: touched }))

const { account, fakeBackend } = await import('@/lib/server/test-context')
const state: { account: UiAccount | null } = { account: null }

// halaman pertama ikut menunggu semua modulnya dimuat
vi.setConfig({ testTimeout: 30_000 })

const DIR = fileURLToPath(new URL('.', import.meta.url))
const pages = readdirSync(DIR, { recursive: true, encoding: 'utf8' }).filter(
  (f) => /(^|\/)(page|layout)\.tsx$/.test(f) && /enterSite\(/.test(readFileSync(DIR + f, 'utf8')),
)

async function open(file: string): Promise<unknown> {
  const { default: Page } = await import(/* @vite-ignore */ DIR + file)
  return Page({
    params: Promise.resolve({ id: 'DT-101' }),
    searchParams: Promise.resolve({}),
    children: null,
  })
}

beforeEach(() => {
  touched.mockClear()
  vi.stubEnv('FMS_API_URL', 'http://be.test')
  // cuma menjawab konteks: halaman yang membaca data lain sebelum cek akses gagal dengan HTTP 404, bukan digest Next
  vi.stubGlobal('fetch', fakeBackend(state))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('daftar halaman terbaca', () => {
  expect(pages).toEqual(expect.arrayContaining(['layout.tsx', 'cameras/page.tsx', 'units/[id]/page.tsx']))
})

it.each(pages)('%s: akun MBMA di WBN dapat 404, data site tidak terbaca', async (file) => {
  state.account = account({}, 'mbma')
  await expect(open(file)).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' })
  expect(touched).not.toHaveBeenCalled()
})

it.each(pages)('%s: wajib ganti password ke /password', async (file) => {
  state.account = account({ mustChangePassword: true })
  await expect(open(file)).rejects.toMatchObject({
    digest: expect.stringMatching(/^NEXT_REDIRECT;\w+;\/password;/),
  })
  expect(touched).not.toHaveBeenCalled()
})

it.each(pages)('%s: tanpa akun ke /login', async (file) => {
  state.account = null
  await expect(open(file)).rejects.toMatchObject({
    digest: expect.stringMatching(/^NEXT_REDIRECT;\w+;\/login;/),
  })
  expect(touched).not.toHaveBeenCalled()
})
