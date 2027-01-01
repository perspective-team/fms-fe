import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import { BASE_URL, DEVELOPER_PASSWORD, login, PASSWORD, s } from '../helpers'

// Tangkapan layar tiap halaman untuk dibandingkan dengan app lama (`compare.mjs`). Cuma membaca, tidak mengubah data.
// Dua sisi harus memakai salinan data yang sama dengan `sim:clock` dikunci, lihat docs/e2e-baseline.md.
const OUT = process.env.SCREENS_DIR
const NOW = process.env.SCREENS_NOW ?? '2026-12-03T02:00:00Z'
const UNIT = process.env.SCREENS_UNIT ?? 'DT-101'

const PAGES = [
  'live',
  'units',
  `units/${UNIT}`,
  'overview',
  'alerts',
  'attendance',
  'operators',
  'cameras',
  'dispatch',
  'chat',
  'site',
  'site/editor',
  'maintenance',
  'cutover',
  'performance',
  'production',
  'fuel',
  'safety',
  'playback',
  'reports',
  'master',
  'settings',
  'shifts',
  'access',
]

// Kanvas peta digambar GPU dan bisa beda tipis tiap kali; video kamera tidak pernah diam. Grafik ECharts juga <canvas>,
// tapi tetap dibandingkan.
const HIDE_MOVING = '.maplibregl-canvas, video { visibility: hidden !important }'

/** Tunggu semua request selesai (kecuali SSE), lalu tunggu dua tangkapan berturut-turut sama persis. */
async function shoot(page: Page, path: string, name: string): Promise<void> {
  const open = new Set<unknown>()
  let lastChange = Date.now()
  page.on('request', (r) => {
    if (r.url().includes('/stream')) return
    open.add(r)
    lastChange = Date.now()
  })
  const done = (r: unknown) => {
    if (open.delete(r)) lastChange = Date.now()
  }
  page.on('requestfinished', done)
  page.on('requestfailed', done)
  // dua sisi yang sama-sama menampilkan pesan error akan terlihat "sama", jadi error server = gagal
  const errors: string[] = []
  page.on('response', (r) => {
    if (r.status() >= 500) errors.push(`${r.status()} ${r.url()}`)
  })

  const res = await page.goto(path)
  expect(res?.status(), `status ${path}`).toBeLessThan(400)
  await expect
    .poll(() => open.size === 0 && Date.now() - lastChange > 1500, { timeout: 60_000, intervals: [250] })
    .toBe(true)

  const file = resolve(OUT ?? '', `${name.replaceAll('/', '_')}.png`)
  let before: Buffer = Buffer.alloc(0)
  await expect
    .poll(
      async () => {
        const now = await page.screenshot({ path: file, animations: 'disabled', style: HIDE_MOVING })
        const same = now.equals(before)
        before = now
        return same
      },
      { timeout: 45_000, intervals: [700], message: `${name} tidak pernah diam` },
    )
    .toBe(true)
  // halaman yang tidak boleh dibuka dialihkan ke menu lain dan gambarnya akan "sama" di dua sisi
  expect(new URL(page.url()).pathname, `${path} dialihkan`).toBe(path)
  expect(errors, `error server di ${name}`).toEqual([])
}

test.describe('tangkapan layar', () => {
  test.skip(!OUT, 'SCREENS_DIR kosong')
  // tinggi, supaya isi yang biasanya perlu di-scroll ikut terbandingkan
  test.use({ viewport: { width: 1600, height: 2000 } })

  // satu login per akun, dipakai ulang oleh semua halaman
  const cookies: Record<string, Awaited<ReturnType<ReturnType<Page['context']>['cookies']>>> = {}
  test.beforeAll(async ({ browser }) => {
    mkdirSync(OUT ?? '', { recursive: true })
    for (const [user, password] of [
      ['admin', PASSWORD],
      ['developer', DEVELOPER_PASSWORD],
    ] as const) {
      if (!password) continue
      const page = await browser.newPage({ baseURL: BASE_URL })
      await login(page, user, password)
      cookies[user] = await page.context().cookies()
      await page.close()
    }
  })

  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(NOW))
  })

  for (const p of PAGES) {
    test(p, async ({ page }) => {
      await page.context().addCookies(cookies.admin ?? [])
      await shoot(page, s(`/${p}`), p)
    })
  }

  test('activity', async ({ page }) => {
    test.skip(!DEVELOPER_PASSWORD, 'Log aktivitas cuma untuk developer: isi DEVELOPER_PASSWORD')
    await page.context().addCookies(cookies.developer ?? [])
    await shoot(page, s('/activity'), 'activity')
  })

  // halaman lintas site: menu Semua site cuma untuk akun dengan beberapa site atau role global
  for (const p of ['sites', 'users', 'tv'])
    test(p, async ({ page }) => {
      test.skip(!DEVELOPER_PASSWORD, 'Halaman lintas site dibuka sebagai developer: isi DEVELOPER_PASSWORD')
      await page.context().addCookies(cookies.developer ?? [])
      await shoot(page, `/${p}`, p)
    })

  test('login', async ({ page }) => shoot(page, '/login', 'login'))

  test('tablet', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await shoot(page, s('/tablet'), 'tablet')
  })
})
