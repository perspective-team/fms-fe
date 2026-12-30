import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'
import { brandIcons } from '@/lib/server/brand'
import { SITE_HEADER } from '@/lib/server/fms-api'
import { withSite } from '@/lib/site-path'

// merek dibaca saat request dari fms-be (bisa beda per server, image sama)
export const dynamic = 'force-dynamic'

/** PWA tablet operator: buka dari layar utama tablet Android, tampil layar penuh landscape. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const site = (await headers()).get(SITE_HEADER)
  const b = await brandIcons()
  return {
    name: `${b.name} Tablet Operator`,
    short_name: b.name,
    start_url: withSite(site, '/tablet'),
    display: 'fullscreen',
    orientation: 'landscape',
    background_color: '#1b1a17',
    theme_color: '#1b1a17',
    icons: [{ src: b.appIcon, sizes: '512x512', type: 'image/png' }],
  }
}
