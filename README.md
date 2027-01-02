# fms-fe

Web Perspective FMS (sistem manajemen armada tambang) dalam Next.js: Control Room untuk laptop dan TV, dan Tablet Operator di `/tablet`. Semua data datang dari backend Go [`fms-be`](https://github.com/perspective-team/fms-be).

[Status](#status) | [Arsitektur](#arsitektur) | [Kebutuhan](#kebutuhan) | [Mulai cepat](#mulai-cepat) | [Konfigurasi](#konfigurasi) | [Perintah](#perintah) | [Struktur folder](#struktur-folder) | [Tes](#tes) | [Build dan deploy](#build-dan-deploy) | [Troubleshooting](#troubleshooting) | [Dokumentasi](#dokumentasi) | [Kontribusi](#kontribusi)

## Status

Tampilan dan perilakunya disalin dari `perspective-fms` (sampai commit `6b171c2`), lalu semua akses database dilepas dan diganti `fms-be`.

| Fase | Isi                                             | Status      |
| ---- | ----------------------------------------------- | ----------- |
| 6A   | Fondasi: workspace, CI, image Docker            | selesai     |
| 6B   | Patokan tes e2e dan tampilan dari app lama      | selesai     |
| 6C   | Lepas dari server: tanpa route API dan database | selesai     |
| 6D   | Login dan data live lewat `fms-be`              | selesai     |
| 6E   | Tes e2e dan banding tampilan terhadap `fms-be`  | selesai     |
| 6F   | Pisahkan tampilan dan logika per domain         | belum mulai |

Fase 6E di atas untuk isi sampai `6c092b59`. Isi baru dari `6b171c2` (Approval P2H, export Excel) menunggu alamat baru di `fms-be`, lihat [docs/superpowers/plans/2027-01-02-catchup-6b171c2.md](docs/superpowers/plans/2027-01-02-catchup-6b171c2.md).

Hasil e2e dan banding tampilan: [docs/e2e-baseline.md](docs/e2e-baseline.md). Rencana tiap fase: [docs/superpowers/plans/2026-12-11-phase-6-fms-fe.md](docs/superpowers/plans/2026-12-11-phase-6-fms-fe.md).

## Arsitektur

```mermaid
flowchart LR
  subgraph laptop["Di laptop"]
    b1["Browser"] -->|"semua alamat"| fe1["fms-fe :3300"]
    fe1 -->|"/api/* dan /site/api/* lewat proxy.ts"| be1["fms-be :4000"]
  end
  subgraph server["Di server"]
    b2["Browser"] --> caddy["Reverse proxy"]
    caddy -->|"semua alamat"| fe2["fms-fe :3200"]
    fe2 -->|"/api/* dan /site/api/* lewat proxy.ts"| be2["fms-be :4000"]
  end
```

- Tiap site punya awalan alamat: `/mbma/live`, `/mbma/tablet`, `/mbma/api/units`. Halaman `/login`, `/sites`, `/users`, `/tv`, dan `/password` milik semua site. Alamat tanpa awalan (`/live`) dialihkan ke site yang terakhir dibuka.
- `/<site>/p2h-doc/<token>` (softcopy P2H dari QR) sengaja terbuka tanpa login: kuncinya token acak di alamat (`apps/web/src/proxy.ts`).
- Browser selalu memanggil `/api/*` dan `/<site>/api/*` di alamat web yang sama, supaya cookie login ikut terkirim. `apps/web/src/proxy.ts` meneruskannya ke `fms-be`.
- Data live (`/api/stream`, `/api/tablet/stream`) memakai SSE di jalur yang sama. Kompresi Next.js dimatikan supaya event tidak tertahan.
- Sesi habis: control room pindah ke `/login` begitu panggilan `/api` berikutnya dijawab 401 (`loginRedirect` di `apps/web/src/lib/api.ts`). Tablet punya layar login sendiri.
- Daftar site, akun, dan merek (nama, logo) diatur di `fms-be`, bukan di sini.

## Kebutuhan

- Node 24 dan pnpm 12
- [`fms-be`](https://github.com/perspective-team/fms-be) jalan di `127.0.0.1:4000`
- Docker, hanya untuk simulator dan build image

## Mulai cepat

Nyalakan backend dulu, di folder `fms-be` (`make setup` cukup sekali):

```bash
make setup
make dev
```

Lalu di terminal lain:

```bash
git clone git@github.com:perspective-team/fms-fe.git
cd fms-fe
cp .env.example .env
pnpm install
pnpm dev
```

Buka `http://localhost:3300` untuk Control Room, `http://localhost:3300/<site>/tablet` untuk tablet. Akun data contoh ada di `data/master/users.json`.

Supaya unit bergerak, jalankan `make e2e-stack` sebagai ganti `pnpm dev`: simulator menyala dulu, lalu dev server. Unit baru bergerak sesudah pemanasan simulator, beberapa menit. Matikan simulatornya dengan `make e2e-stack-down`. Bawaannya `SIM_SITES="mbma:1 wbn:2"`. Cocokkan dengan `make site-list` di `../fms-be` (sesudah `make setup` yang baru, pakai `SIM_SITES="bka:1"`), lihat [docs/TESTING.md](docs/TESTING.md).

## Konfigurasi

Setelan ada di `.env` di root repo (salinan [.env.example](.env.example), tidak ikut di-commit). Dibaca saat server jalan, jadi satu image bisa diarahkan ke server mana pun.

| Variabel             | Bawaan                              | Fungsi                                                                                                                 |
| -------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `FMS_API_URL`        | wajib diisi                         | Alamat `fms-be`, contoh `http://127.0.0.1:4000`                                                                        |
| `DEMO_PANEL_ENABLED` | `true`                              | Tampilkan Demo Panel. Isi `true` atau `false`, samakan dengan `fms-be`                                                 |
| `GPS_ONLY_SITES`     | kosong                              | Id site khusus GPS, dipisah koma. Di fms-fe cuma dipakai halaman Kamera (`data/profiles/gps`), samakan dengan `fms-be` |
| `E2E_DATABASE_URL`   | Postgres fms-be di `127.0.0.1:5442` | Khusus tes e2e: akun uji dan pembersihan data, hanya boleh ke laptop sendiri                                           |

Port dev tidak bisa diisi di `.env`, tulis di depan perintahnya: `WEB_PORT=3301 pnpm dev`.

## Perintah

| Perintah              | Fungsi                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| `pnpm dev`            | Dev server dengan hot reload di port 3300                                                                |
| `pnpm check`          | Typecheck, lint, unit test. Harus hijau sebelum commit                                                   |
| `pnpm lint:fix`       | Rapikan format dan perbaiki lint otomatis                                                                |
| `pnpm build`          | Build produksi (Next.js standalone)                                                                      |
| `pnpm e2e`            | Tes Playwright, aplikasi harus sudah jalan                                                               |
| `make e2e-stack`      | Satu simulator per site ke `fms-be`, lalu `pnpm dev`                                                     |
| `make e2e-stack-down` | Hapus container simulator                                                                                |
| `pnpm gen:api`        | Buat ulang tipe API dari `../fms-be/docs/api/openapi.json` (path lain: `FMS_BE_OPENAPI=<path>` di depan) |

## Struktur folder

```
apps/web          Next.js: halaman control room dan tablet
  src/proxy.ts    teruskan /api/* ke fms-be, cek sesi sebelum halaman dibuka
  src/app         halaman
  src/components  komponen tampilan
  src/lib/server  panggilan ke fms-be dari komponen server (serverGet, uiContext)
packages/domain   rumus dan format angka, tanpa IO
packages/shared   tipe pesan, skema, config site
data/             profil site (master, profiles/wbn, profiles/mbma), merek (brands), aset peta
e2e/              tes Playwright
docs/             dokumentasi
```

## Tes

`pnpm check` menjalankan typecheck, lint, dan unit test tanpa perlu backend.

Tes e2e butuh `make dev` di `../fms-be`, lalu:

```bash
SIM_SITES="bka:1" make e2e-stack   # nomor Redis bka: cek make site-list di ../fms-be
pnpm e2e        # di terminal lain
```

Variabel, tes upload peta, dan cara tanpa image simulator: [docs/TESTING.md](docs/TESTING.md).

## Build dan deploy

```bash
docker build -f apps/web/Dockerfile --build-arg APP_VERSION=<commit> --build-arg BUILD_TIME=<waktu ISO> -t fms-fe .
docker run -p 3200:3200 -e FMS_API_URL=<alamat fms-be> fms-fe
```

- Image jalan di port 3200. Biarkan `HOSTNAME=0.0.0.0`: dengan `127.0.0.1`, halaman site dialihkan ke dirinya sendiri terus-menerus. `FMS_API_URL` wajib diisi saat container start.
- `APP_VERSION` dan `BUILD_TIME` tampil di menu profil. Tanpa itu tertulis "dev".
- Di server, reverse proxy mengirim semua alamat ke `fms-fe`, lalu `proxy.ts` meneruskan `/api/*` dan `/<site>/api/*` ke `fms-be`. `fms-be` tidak membuka port sendiri.
- Naikkan bersama `fms-be` kalau bentuk jawaban API berubah.
- CI menguji build image di setiap PR. Push ke `main` mengirimnya ke `ghcr.io/perspective-team/fms-fe:<sha commit>`. Susunan server ada di `deploy/compose.yml` repo fms-be. Belum ada deploy otomatis.

## Troubleshooting

| Gejala                                                                                            | Penyebab dan solusi                                                                  |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `Konfigurasi .env tidak valid`                                                                    | `.env` belum dibuat atau `FMS_API_URL` kosong. Salin dari `.env.example`             |
| "Server belum bisa dihubungi" atau halaman error, log berisi `ECONNREFUSED` atau `fms-be GET ...` | `fms-be` belum siap, mati, atau menjawab error. Cek `curl localhost:4000/api/health` |
| Port 3300 sudah dipakai                                                                           | `WEB_PORT=3301 pnpm dev`. `WEB_PORT` di `.env` tidak terbaca                         |
| Peta tampil, tetapi unit tidak bergerak                                                           | Simulator belum jalan: pakai `make e2e-stack`                                        |
| Tipe API tidak cocok sesudah `fms-be` berubah                                                     | `pnpm gen:api`                                                                       |
| Tes e2e gagal acak                                                                                | Biasanya laptop kelebihan beban. Tutup proses berat, ulangi file yang gagal saja     |

## Dokumentasi

| Dokumen                                                                                                    | Isi                                      |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| [docs/TESTING.md](docs/TESTING.md)                                                                         | Cara menjalankan tes e2e                 |
| [docs/e2e-baseline.md](docs/e2e-baseline.md)                                                               | Hasil e2e terhadap app lama dan `fms-be` |
| [docs/superpowers/plans/2026-12-11-phase-6-fms-fe.md](docs/superpowers/plans/2026-12-11-phase-6-fms-fe.md) | Rencana Fase 6                           |
| [data/brands/README.md](data/brands/README.md)                                                             | Menambah atau mengganti merek            |
| [CLAUDE.md](CLAUDE.md)                                                                                     | Aturan kode untuk developer dan agen     |

## Kontribusi

1. Branch dari `origin/main`, nama `feat/`, `fix/`, `docs/`, atau `chore/`.
2. Ikuti aturan di [CLAUDE.md](CLAUDE.md). Docs diubah di PR yang sama dengan kode.
3. `pnpm check` harus hijau. Pesan commit bahasa Inggris dengan bentuk `tipe(scope): pesan`.
4. Buka PR ke `main`, assignee `marcoabelz`.

Tidak boleh meng-commit `.env` atau memanggil database langsung dari repo ini.
