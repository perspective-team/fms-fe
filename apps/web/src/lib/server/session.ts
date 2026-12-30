import 'server-only'
import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { SITE_HEADER } from './fms-api'
import { inSite, type SiteUiContext, type UiAccount, type UiSession, uiContext } from './ui-context'

export const CONTROL_COOKIE = 'fms_session'
export const LAST_SITE_COOKIE = 'fms_last_site'

/** Menu lintas site di menu akun. */
export type AccountLinks = { sites: boolean; users: boolean }

/**
 * Halaman pertama akun ini: sesudah login tanpa `next`, dan alamat `/`. Akun tanpa site ikut ke /sites, yang
 * menjelaskan keadaannya; mengirimnya ke /login berputar terus.
 */
export function landingPath(a: Pick<UiAccount, 'mustChangePassword' | 'globalRole' | 'sites'>): string {
  if (a.mustChangePassword) return '/password'
  const [only, second] = a.sites
  return a.globalRole || !only || second ? '/sites' : `/${only.id}`
}

/** Site untuk halaman yang alamatnya tanpa site (`/live`): yang terakhir dibuka kalau masih boleh, selain itu yang pertama. */
export function landingSite(sites: { id: string }[], last: string | undefined): string | null {
  return (sites.find((s) => s.id === last) ?? sites[0])?.id ?? null
}

/** Halaman lintas site yang boleh dibuka akun ini. Sama dengan pintu `GET /api/users`: role global atau admin di satu site. */
export function accountLinks(a: UiAccount): AccountLinks {
  return {
    sites: landingPath(a) === '/sites',
    users: a.globalRole !== null || a.sites.some((s) => s.roleId === 'admin'),
  }
}

/** Akun yang sedang login, tanpa melihat site. null = belum login atau akunnya nonaktif. */
export async function currentAccount(): Promise<UiAccount | null> {
  return (await uiContext()).account
}

/** Baris pertama halaman di dalam site yang tidak butuh login control room (tablet). */
export async function applyRequestSite(): Promise<SiteUiContext> {
  if (!(await headers()).get(SITE_HEADER)) notFound()
  const ctx = await uiContext()
  if (!inSite(ctx)) notFound()
  return ctx
}

/**
 * Baris pertama layout dan halaman di `app/(app)` yang membaca data site: pasang site, lalu cek akses akun.
 * Halaman mengecek sendiri karena Next bisa melewati layout. Tanpa akun ke /login, wajib ganti password ke
 * /password, tanpa akses 404.
 */
export async function enterSite(): Promise<{
  siteId: string
  user: UiSession['user']
  session: UiSession
  account: UiAccount
  ctx: SiteUiContext
}> {
  const ctx = await applyRequestSite()
  const { account, session, site } = ctx
  if (!account) redirect('/login')
  if (account.mustChangePassword) redirect('/password')
  if (!session) notFound()
  return { siteId: site.id, user: session.user, session, account, ctx }
}

/**
 * Baris pertama layout dan halaman di `app/(core)`, yang tidak punya site. Halaman mengecek sendiri karena layout
 * tidak jalan ulang saat pindah halaman.
 */
export async function pageAccount(): Promise<UiAccount> {
  const account = await currentAccount()
  if (!account) redirect('/login')
  if (account.mustChangePassword) redirect('/password')
  return account
}
