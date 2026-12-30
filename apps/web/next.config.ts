import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadRootEnv } from '@fms/shared/config'
import type { NextConfig } from 'next'

// Satu file .env di root repo untuk semua app.
loadRootEnv()

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: repoRoot,
  transpilePackages: ['@fms/domain', '@fms/shared'],
  typedRoutes: true,
  poweredByHeader: false,
  reactStrictMode: true,
  // gzip Next menahan event SSE (/api/stream) sampai buffer penuh; kompresi urusan reverse proxy di depan
  compress: false,
  allowedDevOrigins: ['*.local', '192.168.*.*', '10.*.*.*', '172.*.*.*'],
  // proxy.ts memotong body di 10 MB tanpa error: DXF desain boleh 20 MB (overlay.schema.ts) ditambah ruang multipart
  // proxyTimeout (bawaan 30 detik): menggabung potongan peta besar di fms-be boleh sampai 10 menit
  experimental: { proxyClientMaxBodySize: '22mb', proxyTimeout: 11 * 60_000 },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        ],
      },
      {
        source: '/map/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }],
      },
    ]
  },
}

export default nextConfig
