import 'server-only'
import { headers } from 'next/headers'
import { env } from './env'

const TIMEOUT_MS = 10_000

/**
 * GET ke fms-be dari komponen server, dengan cookie dan bahasa request ini. Balikan `data` dari `{ data }`.
 * fms-be mati, lambat (lebih dari 10 detik), atau menjawab selain 2xx: throw, `app/error.tsx` yang tampil.
 */
export async function serverGet<T>(path: `/api/${string}`): Promise<T> {
  const h = await headers()
  const res = await fetch(`${env().FMS_API_URL}${path}`, {
    headers: { cookie: h.get('cookie') ?? '', 'accept-language': h.get('accept-language') ?? '' },
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`fms-be GET ${path}: HTTP ${res.status}`)
  return ((await res.json()) as { data: T }).data
}
