# CLAUDE.md: fms-fe

Front end Perspective FMS (Control Room + Tablet Operator), Next.js. Semua data dari backend Go `fms-be`
(repo `perspective-team/fms-be`, biasanya di `../fms-be`). Asalnya salinan `perspective-fms/apps/web`
(commit `1b7ae31`, bagian front end sudah disusulkan sampai `6b171c2`, cara menyusulkan: `docs/superpowers/plans/2026-12-30-catchup-6c092b5.md`,
alamat fms-be yang masih ditunggu: `docs/superpowers/plans/2027-01-02-catchup-6b171c2.md`).

Rencana kerja: `docs/superpowers/plans/2026-12-11-phase-6-fms-fe.md` (Fase 6A sampai 6F, tiap fase punya gerbang).
Aturan UI (token warna, `tr()`, format angka, state memuat/kosong/error, peta 20 fps) sama dengan
`perspective-fms/CLAUDE.md` bagian "Aturan UI" dan `perspective-fms/docs/06-design-system.md`.

## Aturan

- **Tanpa backend campur.** FE tidak pernah bicara ke backend Next lama, Postgres, atau Redis. Hanya `fms-be`
  (browser lewat `/api/*` same-origin, komponen server lewat `FMS_API_URL`).
- **Tampilan dan logic dipisah** (berlaku penuh setelah Fase 6F per domain):
  `src/features/<domain>/api.ts` (query key + fungsi API), `hooks/use-*.ts` (ambil data, hitungan, handler),
  `components/*.tsx` (cuma render). File `.tsx` tidak memanggil `fetch`, `useQuery`, atau `api` langsung.
- Fase 6A sampai 6E: tampilan dan perilaku sama persis dengan app lama. Refactor baru di 6F.
- Tipe API dari `docs/api/openapi.json` fms-be: `pnpm gen:api` menulis `apps/web/src/lib/api-schema.d.ts`, tipe
  respons yang dipakai UI ada di `apps/web/src/lib/api-types.ts` (sebagian masih salinan backend lama, pindah ke
  tipe generate di 6F). Tipe respons baru jangan ditulis manual.
- Satu alamat per site: `/mbma/live`, `/mbma/api/units`. Halaman lintas site (`/login`, `/sites`, `/users`, `/tv`, `/password`) dan API global
  tanpa awalan. Di klien jangan pakai `next/link`, `useRouter`, `usePathname`, atau `fetch('/api/...')` langsung: pakai `SiteLink`,
  `useSiteRouter()`, `useSitePathname()`, `api()`, `sitePath()`, dan `useSitePath()` untuk `href`/`src` (dijaga `lib/site-links.test.ts`).
- Server component yang membaca data site memanggil `await enterSite()` atau `await applyRequestSite()`; halaman `app/(app)` selalu
  `enterSite()` (`applyRequestSite()` tidak mengecek akses akun). Layout dan halaman `app/(core)` mulai dengan `await pageAccount()`.
  Semuanya di `src/lib/server/session.ts` dan dijaga `site-entry.test.ts`: layout bisa dilewati Next. Tulis `x-fms-site` cuma di `proxy.ts`.
- Komponen server memanggil fms-be lewat `serverGet` (`src/lib/server/fms-api.ts`); sesi, hak akses, profil site,
  zona waktu site (satu zona, tanpa konversi), dan jadwal shift dari `uiContext()`
  (`src/lib/server/ui-context.ts`, `GET /api/ui/context`, di dalam site `GET /<site>/api/ui/context`), dipasang per request, tidak pernah per proses. Browser memanggil `/api/*` same-origin; `src/proxy.ts` meneruskannya ke `FMS_API_URL` (dibaca saat jalan, bukan saat build).
- Nama dan logo produk dari merek aktif (`useBrand()`, di server `src/lib/server/brand.ts`), jangan ditulis langsung di
  komponen. Id merek dari `uiContext().brand` (diatur `FMS_BRAND` di fms-be), fms-fe tidak punya setelan merek. File logo dan file peta site datang dari fms-be (`/api/brand/<file>`, `/api/map/site/<file>`).
- Setiap dropdown pakai `SearchSelect`; di e2e pilih opsi lewat `pickOption` (`e2e/helpers.ts`).
- Jangan pakai em dash atau en dash di UI, komentar, atau docs.
- Commit: conventional commits bahasa Inggris, tanpa baris atribusi Claude. PR ke `main`, assignee `marcoabelz`.
- Perintah shell (juga untuk subagent): baca pakai Read/Grep/Glob, ubah pakai Edit/Write, satu perintah sederhana
  per panggilan, tanpa `$(...)`, loop, atau `rm -rf`.

## Port lokal

| Apa                       | Alamat                                              |
| ------------------------- | --------------------------------------------------- |
| fms-fe dev                | `localhost:3300`                                    |
| fms-be api                | `127.0.0.1:4000` (Postgres 5442, Redis 6390)        |
| demo lama perspective-fms | `localhost:3200` (jangan dimatikan atau di-restart) |

## Perintah

```
pnpm install
pnpm dev        # localhost:3300, butuh FMS_API_URL di .env (fms-be jalan)
pnpm gen:api    # tipe API dari ../fms-be/docs/api/openapi.json (FMS_BE_OPENAPI untuk path lain)
pnpm check      # typecheck + lint + test, wajib hijau sebelum commit
pnpm build
pnpm e2e        # Playwright, app harus jalan (BASE_URL bawaan localhost:3300)
make e2e-stack  # simulator lama (SIM_IMAGE), satu per site (SIM_SITES), ke Postgres/Redis fms-be + pnpm dev; butuh make dev di ../fms-be
make e2e-stack-down  # hapus container simulator e2e saja
docker build -f apps/web/Dockerfile .
```
