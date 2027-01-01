import { randomBytes } from 'node:crypto'
import { type Browser, type BrowserContext, expect, type Page } from '@playwright/test'
import bcrypt from 'bcryptjs'
import type { Db } from './db'
import { BASE_URL } from './helpers'

// Akun uji dibuat langsung di core dengan password acak, dan dihapus lagi oleh tes yang membuatnya.
const SECRET = randomBytes(18).toString('base64url')

export const secretHash = () => bcrypt.hash(SECRET, 10)

export async function removeAccounts(core: Db, ids: string[]): Promise<void> {
  await core`DELETE FROM core.account_site WHERE account_id IN ${core(ids)}`
  await core`DELETE FROM core.account WHERE id IN ${core(ids)}`
}

export async function signedIn(
  browser: Browser,
  username: string,
): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext({ baseURL: BASE_URL })
  const res = await ctx.request.post('/api/auth/login', { data: { username, password: SECRET } })
  expect(res.status()).toBe(200)
  return { ctx, page: await ctx.newPage() }
}

/** Panel satu akun di halaman Pengguna. */
export async function openPanel(page: Page, id: string) {
  await page.getByRole('searchbox', { name: 'Cari nama atau username' }).fill(id)
  await page.getByRole('button', { name: `Atur ${id}`, exact: true }).click()
  return page.getByRole('dialog', { name: id })
}
