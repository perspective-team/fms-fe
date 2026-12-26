# fms-fe

Front end Perspective FMS: Control Room (web, laptop/TV) dan Tablet Operator (`/tablet`), Next.js.
Semua data datang dari backend Go [`fms-be`](https://github.com/perspective-team/fms-be).

Status: 6A (fondasi) dan 6C (lepas dari server: tanpa route API, tanpa akses DB) selesai; 6D (login + data live terhadap fms-be) selesai; 6B: baseline e2e selesai (2 run); 6E: e2e terhadap fms-be dan perbandingan tampilan 25 halaman selesai (27 Des), laporan belum dilihat Abel. Front end sudah disusulkan ke `perspective-fms` `2258cc9e` (25 Des), hasil e2e dan tampilan di [docs/e2e-baseline.md](docs/e2e-baseline.md). Rencana lengkap: [`docs/superpowers/plans/2026-12-11-phase-6-fms-fe.md`](docs/superpowers/plans/2026-12-11-phase-6-fms-fe.md).

## Jalankan di laptop

Butuh Node 24 dan pnpm 12. `fms-be` jalan di `127.0.0.1:4000` (`make dev` di repo fms-be).

```bash
cp .env.example .env
pnpm install
pnpm dev
```

Buka `http://localhost:3300`.

Port lain: `WEB_PORT=3301 pnpm dev` (`WEB_PORT` di `.env` tidak terbaca).

Pindah site dilakukan di server fms-be lewat `DATABASE_URL` + `FMS_SITE` (satu database per site), bukan di sini.

Isi `.env`: `FMS_API_URL` (alamat fms-be; dibaca saat server jalan, jadi satu image bisa
diarahkan ke server mana pun), `DEMO_PANEL_ENABLED`. Merek (nama dan logo) ikut `FMS_BRAND` di fms-be, tidak diisi
di sini (`data/brands/README.md`). Browser memanggil `/api/*` di alamat fms-fe sendiri, lalu
`apps/web/src/proxy.ts` meneruskannya ke fms-be, supaya cookie login tetap jalan. Stream live (`/api/stream`,
`/api/tablet/stream`) ikut jalur yang sama tanpa ditahan (`compress: false` di `next.config.ts`).

Sesi habis: halaman control room yang masih terbuka pindah ke `/login` begitu panggilan `/api` berikutnya dijawab
401 (`loginRedirect` di `apps/web/src/lib/api.ts`). Tablet punya layar login sendiri.

**Di server:** reverse proxy (Caddy) mengirim `/api/*` langsung ke fms-be dan sisanya ke fms-fe, di satu alamat.
Jalur lewat `proxy.ts` dipakai di laptop dan sebagai cadangan.

**Image produksi:** jalan di port 3200. `FMS_API_URL` wajib diisi saat container start (dibaca saat jalan, bukan
saat build). Versi di menu profil diisi saat build: `--build-arg APP_VERSION=<commit> --build-arg BUILD_TIME=<ISO>`
(tanpa itu tampil "dev"). Di luar Docker, `.env` dibaca dari root repo lewat `loadRootEnv()` (`@fms/shared/config`).

## Perintah

| Perintah                                | Isi                                                                                                          |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `pnpm dev`                              | Dev server dengan hot reload di port 3300                                                                    |
| `pnpm check`                            | Typecheck, lint, unit test (wajib hijau sebelum commit)                                                      |
| `pnpm build`                            | Build produksi (Next.js standalone)                                                                          |
| `pnpm e2e`                              | Tes Playwright, app harus sudah jalan                                                                        |
| `make e2e-stack`                        | Simulator lama ke fms-be lalu `pnpm dev` (untuk e2e)                                                         |
| `make e2e-stack-down`                   | Hapus container simulator e2e (`fms-fe-e2e-sim`)                                                             |
| `pnpm gen:api`                          | Buat ulang tipe API dari `../fms-be/docs/api/openapi.json` (path lain: `FMS_BE_OPENAPI=<path> pnpm gen:api`) |
| `docker build -f apps/web/Dockerfile .` | Image produksi                                                                                               |

### Tes e2e terhadap fms-be

Jalankan `make dev` di `../fms-be` dulu, lalu `make e2e-stack` di sini, lalu `pnpm e2e` di terminal lain.
`make e2e-stack` menjalankan simulator lama (image `SIM_IMAGE`, bawaan
`ghcr.io/perspective-team/perspective-fms-simulator:latest`) ke Postgres 5442 dan Redis 6390 milik fms-be.
Pembersihan data tes (`e2e/db.ts`) memakai `E2E_DATABASE_URL` dan cuma mau ke `127.0.0.1`/`localhost`.

`site-map-import.spec.ts` juga butuh `make mapconv` di `../fms-be`. Kalau api memakai database lain, isi
`SIM_DATABASE_URL`, `E2E_DATABASE_URL`, dan `MAPCONV_DATABASE_URL` ke database yang sama. Jangan jalankan bareng tes berat
lain: laptop yang kelebihan beban bikin tes gagal palsu.

Tanpa image: jalankan simulator langsung dari repo lama, di `perspective-fms/apps/simulator`:

```bash
DATABASE_URL=postgres://fms:fms_dev_pw@127.0.0.1:5442/fms?sslmode=disable REDIS_URL=redis://127.0.0.1:6390/0 pnpm exec tsx src/main.ts
```

lalu `FMS_API_URL=http://127.0.0.1:4000 DEMO_PANEL_ENABLED=true pnpm dev` di sini.

## Struktur

```
apps/web         Next.js: halaman control room dan tablet
  src/proxy.ts   teruskan /api/* ke fms-be, cek sesi sebelum halaman dibuka
  src/lib/server panggilan fms-be dari komponen server (serverGet, uiContext)
packages/domain  rumus dan format angka (tanpa IO)
packages/shared  tipe pesan, skema, config site
e2e/             tes Playwright
data/            profil site (`master`, `profiles/wbn`, `profiles/mbma`), merek (`brands`), aset peta
```

Aturan kerja untuk developer dan agen ada di `CLAUDE.md`.
