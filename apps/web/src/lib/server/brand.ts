import 'server-only'
import { type Brand, loadBrand } from '@fms/shared/config'
import { headers } from 'next/headers'
import type { BrandLite } from '@/lib/brand'
import { uiContext } from './ui-context'

/** File logo disajikan fms-be. `?v=<merek>`: ganti merek = URL baru, logo lama di cache browser tidak terpakai. */
const url = (b: Brand, file: string) => `/api/brand/${file}?v=${b.id}`

/**
 * Merek aktif, dipilih fms-be (`brand` di konteks layar). fms-be mati = merek bawaan `btp`, tidak melempar di sini,
 * karena layout akar yang gagal ikut menjatuhkan halaman error.
 */
async function activeBrand(): Promise<Brand> {
  await headers() // di luar catch: sinyal render dinamis Next tidak boleh tertelan
  const ctx = await uiContext().catch(() => null)
  return loadBrand(ctx?.brand)
}

/** Merek aktif dalam bentuk kecil untuk klien (lewat BrandProvider di layout akar). */
export async function brandLite(): Promise<BrandLite> {
  const b = await activeBrand()
  const logo = (l: Brand['logo']) => ({
    onDark: url(b, l.on_dark),
    onLight: url(b, l.on_light),
    ratio: l.ratio,
  })
  return {
    id: b.id,
    name: b.name,
    short: b.short,
    mark: logo(b.mark),
    logo: logo(b.logo),
    full: logo(b.full),
    intro: b.intro ?? null,
  }
}

/** URL favicon dan ikon aplikasi merek aktif (metadata dan manifest). */
export async function brandIcons() {
  const b = await activeBrand()
  return { name: b.name, short: b.short, favicon: url(b, b.favicon), appIcon: url(b, b.app_icon) }
}
