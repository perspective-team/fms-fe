import { canAccess } from '@fms/domain'
import { type NextRequest, NextResponse } from 'next/server'
import { localeFromCookieHeader, translate } from '@/lib/i18n'
import { menuForPath } from '@/lib/nav'
import { env } from '@/lib/server/env'
import { FmsApiError, fmsGet, SITE_HEADER } from '@/lib/server/fms-api'
import { CONTROL_COOKIE, LAST_SITE_COOKIE, landingPath, landingSite } from '@/lib/server/session'
import { accessMapOf, type UiContext } from '@/lib/server/ui-context'
import { isGlobalPath, splitSite, withSite } from '@/lib/site-path'

const MANIFEST = '/manifest.webmanifest'
const TABLET_PAGE = /^\/tablet(?:\/|$)/

/** Softcopy P2H dari QR, sengaja tanpa login: yang membuka harus tahu token acaknya. */
const P2H_DOC = /^\/p2h-doc\/[A-Za-z0-9_-]{22}$/

/** Next mencocokkan route sesudah decode (`/%61ccess` = `/access`), jadi keputusan di sini juga. */
function decode(path: string): string {
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
}

/**
 * Alamat per site: halaman `/mbma/live` diteruskan ke `/live` dengan header `x-fms-site`, API `/mbma/api/...` dan
 * `/api/...` ke fms-be apa adanya (fms-be yang mengecek site, sesi, dan hak akses). Halaman site yang tidak ada dan
 * site tanpa akses sama-sama jadi halaman 404. Halaman mengecek akses sekali lagi (`enterSite`).
 */
async function decide(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl
  const { site: id, path } = splitSite(pathname)
  const route = decode(path)

  // header kiriman klien selalu dibuang: komponen server percaya x-fms-site
  const headers = new Headers(request.headers)
  headers.delete(SITE_HEADER)
  const next = () => NextResponse.next({ request: { headers } })
  const toSite = (site: string) => {
    headers.set(SITE_HEADER, site)
    const url = request.nextUrl.clone()
    url.pathname = path
    return NextResponse.rewrite(url, { request: { headers } })
  }
  const redirect = (to: string) => NextResponse.redirect(new URL(to, request.url))
  /** Tanpa rewrite tidak ada route yang cocok, jadi Next menampilkan halaman 404-nya. */
  const notFound = next

  // Di sini, bukan di rewrites() next.config: alamat fms-be dibaca saat jalan (rewrites() dibekukan saat build).
  // Ditempel ke origin, bukan `new URL(pathname, base)`: `//host/...` akan dibaca sebagai host lain.
  if (/^\/api(?:\/|$)/.test(route)) {
    const url = new URL(env().FMS_API_URL)
    // bukan withSite(): route global di bawah site (`/mbma/api/auth/me`) harus tetap 404 di fms-be
    url.pathname = id ? `/${id}${path}` : path
    url.search = search
    return NextResponse.rewrite(url, { request: { headers } })
  }

  const cookie = request.headers.get('cookie') ?? ''
  /** null = site ini tidak ada atau nonaktif */
  const context = (site: string | null) =>
    fmsGet<UiContext>(withSite(site, '/api/ui/context'), { cookie }).catch((err: unknown) => {
      if (site && err instanceof FmsApiError && err.status === 404) return null
      throw err
    })

  if (id) {
    if (isGlobalPath(route)) return notFound()
    if (TABLET_PAGE.test(route) || P2H_DOC.test(route) || route === MANIFEST)
      return (await context(id)) ? toSite(id) : notFound()
  } else {
    if (isGlobalPath(route) || route === MANIFEST) return next()
    if (TABLET_PAGE.test(route)) {
      // aplikasi Android yang alamat servernya belum diberi nama site
      const legacy = (await context(null))?.legacyTabletSite
      return legacy ? redirect(withSite(legacy, path) + search) : notFound()
    }
  }

  const toLogin = () =>
    redirect(pathname === '/' ? '/login' : `/login?next=${encodeURIComponent(pathname + search)}`)
  if (!request.cookies.has(CONTROL_COOKIE)) return toLogin()

  const inSite = await context(id)
  // site yang tidak ada: akunnya tetap dilihat, supaya jawabannya sama dengan site tanpa akses
  const account = (inSite ?? (await context(null)))?.account
  if (!account) return toLogin() // cookie kedaluwarsa atau dicabut
  if (account.mustChangePassword) return redirect('/password')

  if (!id) {
    const last = landingSite(account.sites, request.cookies.get(LAST_SITE_COOKIE)?.value)
    return redirect(last && route !== '/' ? withSite(last, path) + search : landingPath(account))
  }

  const session = inSite?.session
  if (!session) return notFound()
  if (!session.home) {
    // role tanpa satu pun halaman: jangan redirect (cegah redirect berulang)
    return new NextResponse(
      translate(
        localeFromCookieHeader(cookie),
        'Akun ini belum punya menu. Hubungi developer untuk menambah akses.',
      ),
      { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8' } },
    )
  }
  if (route === '/') return redirect(withSite(id, session.home))

  const item = menuForPath(route)
  if (item && !canAccess(accessMapOf(session), session.user.role, item.key))
    return redirect(withSite(id, `${session.home}?denied=${item.key}`))
  const response = toSite(id)
  if (item)
    response.cookies.set(LAST_SITE_COOKIE, id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: (request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol).startsWith('https'),
      path: '/',
      maxAge: 365 * 24 * 60 * 60,
    })
  return response
}

/** Error di proxy tidak sampai ke `app/error.tsx`, jadi fms-be yang mati atau lambat dijawab di sini. */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  try {
    return await decide(request)
  } catch (err) {
    console.error(err)
    return new NextResponse(
      translate(
        localeFromCookieHeader(request.headers.get('cookie')),
        'Server belum bisa dihubungi. Tunggu sebentar lalu muat ulang halaman.',
      ),
      { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '5' } },
    )
  }
}

/** Yang dikecualikan cuma file statis: tidak ada kode server yang bisa menerima `x-fms-site` palsu. */
export const config = {
  matcher: ['/((?!_next/static|_next/image|map/|brand/|media/|favicon.ico|icon.svg).*)'],
}
