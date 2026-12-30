import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SCHEMA = resolve(import.meta.dirname, '../apps/web/src/lib/api-schema.d.ts')

/** Semua route fms-be dari `pnpm gen:api`, supaya route baru ikut dites tanpa didaftarkan. `path` memuat `{param}`. */
export function listApiRoutes(): { path: string; methods: string[] }[] {
  const src = readFileSync(SCHEMA, 'utf8')
  // bentuk sesudah `pnpm lint:fix`: kutip tunggal, indentasi 2 spasi
  const routes = [...src.matchAll(/^ {2}'(\/api\/[^']*)': \{\n([\s\S]*?)^ {2}\}$/gm)].map(
    ([, path = '', body = '']) => ({
      path,
      methods: [...body.matchAll(/^ {4}(get|post|put|patch|delete): /gm)].map((m) =>
        (m[1] ?? '').toUpperCase(),
      ),
    }),
  )
  if (routes.length === 0)
    throw new Error('api-schema.d.ts tidak terbaca. Jalankan pnpm gen:api lalu pnpm lint:fix.')
  return routes
}
