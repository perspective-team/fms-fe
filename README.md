# fms-fe

Front end Perspective FMS: Control Room (web, laptop/TV) dan Tablet Operator (`/tablet`), Next.js.
Semua data datang dari backend Go [`fms-be`](https://github.com/perspective-team/fms-be).

Status: Fase 6A (fondasi). Rencana lengkap: [`docs/superpowers/plans/2026-12-11-phase-6-fms-fe.md`](docs/superpowers/plans/2026-12-11-phase-6-fms-fe.md).

## Jalankan di laptop

Butuh Node 24 dan pnpm 12. `fms-be` jalan di `127.0.0.1:4000` (`make dev` di repo fms-be).

```bash
cp .env.example .env
pnpm install
pnpm dev
```

Buka `http://localhost:3300`.

## Perintah

| Perintah                                | Isi                                                     |
| --------------------------------------- | ------------------------------------------------------- |
| `pnpm dev`                              | Dev server dengan hot reload di port 3300               |
| `pnpm check`                            | Typecheck, lint, unit test (wajib hijau sebelum commit) |
| `pnpm build`                            | Build produksi (Next.js standalone)                     |
| `pnpm e2e`                              | Tes Playwright, app harus sudah jalan                   |
| `docker build -f apps/web/Dockerfile .` | Image produksi                                          |

## Struktur

```
apps/web         Next.js: halaman control room dan tablet
packages/domain  rumus dan format angka (tanpa IO)
packages/shared  tipe pesan, skema, config site
e2e/             tes Playwright
data/            aset peta dan master site (disalin ke public/ saat dev/build)
```

Aturan kerja untuk developer dan agen ada di `CLAUDE.md`.
