import 'server-only'
import { headers } from 'next/headers'
import { withSite } from '@/lib/site-path'
import { env } from './env'

const TIMEOUT_MS = 10_000

/** Header internal dari `proxy.ts`: site di alamat halaman ini. Kiriman klien dibuang di sana. */
export const SITE_HEADER = 'x-fms-site'

/** fms-be menjawab selain 2xx. */
export class FmsApiError extends Error {
  constructor(
    readonly status: number,
    path: string,
  ) {
    super(`fms-be GET ${path}: HTTP ${status}`)
  }
}

/** GET ke fms-be, alamat apa adanya. Balikan `data` dari `{ data }`. Dipakai juga oleh `proxy.ts`. */
export async function fmsGet<T>(path: string, init: HeadersInit): Promise<T> {
  const res = await fetch(`${env().FMS_API_URL}${path}`, {
    headers: init,
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) throw new FmsApiError(res.status, path)
  return ((await res.json()) as { data: T }).data
}

/**
 * GET ke fms-be dari komponen server, dengan cookie, bahasa, dan site request ini (`/api/units` di `/mbma/units`
 * jadi `/mbma/api/units`). fms-be mati, lambat (lebih dari 10 detik), atau menjawab selain 2xx: throw,
 * `app/error.tsx` yang tampil.
 */
export async function serverGet<T>(path: `/api/${string}`): Promise<T> {
  const h = await headers()
  return fmsGet<T>(withSite(h.get(SITE_HEADER), path), {
    cookie: h.get('cookie') ?? '',
    'accept-language': h.get('accept-language') ?? '',
  })
}
