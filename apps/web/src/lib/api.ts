import { localizeData, tr } from '@/lib/i18n'
import { sitePath, stripSite } from '@/lib/site-path'

/** Fetch JSON ke API sendiri dengan format `{ data } | { error }`. Dipakai di klien. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** field tambahan di body error (server `AppError.extra`), mis. `suggestedEpsg` */
    readonly extra: Record<string, unknown> = {},
  ) {
    super(message)
  }
}

/**
 * Aturan retry TanStack Query: putus jaringan (status 0) dan 5xx dicoba lagi (maks 2x);
 * 4xx asli (sesi, validasi, konflik) tidak, karena hasilnya akan sama.
 */
export function shouldRetry(count: number, err: unknown): boolean {
  const clientError = err instanceof ApiError && err.status >= 400 && err.status < 500
  return !clientError && count < 2
}

/**
 * Halaman login untuk 401 dari `path` saat halaman `here` terbuka, atau null. fms-be bisa mencabut sesi saat
 * halaman control room masih terbuka; tanpa ini layar cuma menampilkan error. Tablet dan form login menangani
 * 401 sendiri.
 */
export function loginRedirect(status: number, path: string, here: { pathname: string; search: string }) {
  if (status !== 401 || path.startsWith('/api/auth/') || path.startsWith('/api/tablet')) return null
  if (here.pathname === '/login' || stripSite(here.pathname).startsWith('/tablet')) return null
  return `/login?next=${encodeURIComponent(here.pathname + here.search)}`
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init
  let res: Response
  try {
    res = await fetch(sitePath(path), {
      ...rest,
      headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
      credentials: 'same-origin',
    })
  } catch {
    throw new ApiError(0, 'NETWORK', tr('Koneksi ke server putus. Cek jaringan lalu coba lagi.'))
  }
  const body = (await res.json().catch(() => null)) as {
    data?: T
    error?: { code: string; message: string } & Record<string, unknown>
  } | null
  const login = typeof window === 'undefined' ? null : loginRedirect(res.status, path, window.location)
  if (login) window.location.assign(login)
  if (!res.ok || !body || body.error) {
    const { code, message, ...extra } = body?.error ?? {}
    throw new ApiError(
      res.status,
      typeof code === 'string' ? code : 'HTTP_ERROR',
      typeof message === 'string'
        ? message
        : tr('Permintaan gagal (HTTP {0}). Coba lagi sebentar lagi.', res.status),
      extra,
    )
  }
  return localizeData(body.data as T)
}
