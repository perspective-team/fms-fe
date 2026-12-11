import { canAccess } from '@fms/domain'
import { type NextRequest, NextResponse } from 'next/server'
import { localeFromCookieHeader, translate } from '@/lib/i18n'
import { menuForPath } from '@/lib/nav'
import { env } from '@/lib/server/env'
import { accessMapOf, type UiContext } from '@/lib/server/ui-context'

/** Halaman tanpa login control room. Tablet punya sesi sendiri (fms_tablet). */
const PUBLIC_PREFIXES = ['/login', '/tablet']

function isPublic(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

function toLogin(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl
  const url = new URL('/login', request.url)
  if (pathname !== '/') url.searchParams.set('next', pathname + search)
  return NextResponse.redirect(url)
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  // /api/* ke fms-be, same-origin supaya cookie ikut; fms-be sendiri yang menjawab 401/403. Di sini, bukan di
  // rewrites() next.config, karena alamat fms-be dibaca saat jalan (rewrites() dibekukan saat build).
  if (pathname.startsWith('/api/')) return NextResponse.rewrite(new URL(pathname + search, env().FMS_API_URL))
  if (isPublic(pathname)) return NextResponse.next()

  const cookie = request.headers.get('cookie') ?? ''
  if (!request.cookies.has('fms_session')) return toLogin(request)

  const res = await fetch(`${env().FMS_API_URL}/api/ui/context`, {
    headers: { cookie },
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`fms-be GET /api/ui/context: HTTP ${res.status}`)
  const session = ((await res.json()) as { data: UiContext }).data.session
  if (!session) return toLogin(request) // cookie kedaluwarsa atau dicabut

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
  if (pathname === '/') return NextResponse.redirect(new URL(session.home, request.url))

  const item = menuForPath(pathname)
  if (item && !canAccess(accessMapOf(session), session.user.role, item.key)) {
    const url = new URL(session.home, request.url)
    url.searchParams.set('denied', item.key)
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|map/|brand/|media/|favicon.ico|icon.svg|manifest.webmanifest).*)'],
}
