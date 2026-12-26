import 'server-only'
import { z } from 'zod'

const schema = z.object({
  FMS_API_URL: z.url('FMS_API_URL wajib diisi alamat fms-be, contoh http://127.0.0.1:4000'),
  DEMO_PANEL_ENABLED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
})

export type ServerEnv = z.infer<typeof schema>

let cached: ServerEnv | null = null

/** Env server tervalidasi, dibaca saat server jalan (bukan saat build). Gagal cepat dengan pesan jelas. */
export function env(): ServerEnv {
  if (cached) return cached
  const parsed = schema.safeParse(process.env)
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    throw new Error(`Konfigurasi .env tidak valid. ${detail}`)
  }
  cached = parsed.data
  return cached
}
