# Tes e2e

Kembali ke [README](../README.md). Hasil yang sudah pernah dijalankan ada di [e2e-baseline.md](e2e-baseline.md).

Tes Playwright di `e2e/` membuka aplikasi sungguhan, jadi `fms-be`, simulator, dan `fms-fe` harus sudah jalan.

> Multi-site (`6c092b59`) lulus e2e penuh pada 31 Des 2026, hasilnya di [e2e-baseline.md](e2e-baseline.md#multi-site-31-des-2026). Langkah dengan database dan Redis sendiri, supaya data `make dev` tidak tersentuh, ada di [rencana catch-up](superpowers/plans/2026-12-30-catchup-6c092b5.md#e2e-dengan-database-sendiri). Hampir semua spec memakai unit site `bka` (`DT-103`, `DT-204`), jadi `bka` harus aktif di fms-be dan ikut di `SIM_SITES` (bawaan `mbma:1 wbn:2` tidak memuatnya).

> Isi `6b171c2` (Approval P2H, export Excel) belum bisa dites terhadap `fms-be`: `export.spec.ts`, `p2h-approval.spec.ts`, dan semua spec yang memakai `submitP2h` atau `startTabletShift` gagal sampai `fms-be` punya alamat di [rencana catch-up 6b171c2](superpowers/plans/2027-01-02-catchup-6b171c2.md#yang-harus-dibuat-di-fms-be).

## Cara jalan

1. Di `../fms-be`: `make dev`. Jangan dari worktree kedua: Postgres dan Redis bersama bisa dibuat ulang.
   Database baru: Masuk cepat harus dinyalakan dulu (`core.app_setting.quick_login_enabled`), kalau tidak semua akun demo ditolak.
2. Di sini: `make e2e-stack` (satu simulator per site, lalu `pnpm dev` dengan Demo Panel).
3. Di terminal lain: `pnpm e2e`. Satu file saja: `pnpm e2e e2e/smoke.spec.ts`.
4. Selesai: `make e2e-stack-down` menghapus container simulator (`fms-fe-e2e-sim-<site>`) untuk site di `SIM_SITES`. `fms-be` dan demo lama tidak disentuh.

Pertama kali di laptop baru, unduh browsernya dulu: `pnpm exec playwright install chromium`.

`make e2e-stack` menjalankan simulator lama (image `SIM_IMAGE`, bawaan `ghcr.io/perspective-team/perspective-fms-simulator:sha-6c092b5`)
ke Postgres 5442 (`fms_app`) dan Redis 6390 milik fms-be, satu container per site. Jangan ada simulator lain untuk site yang sama.
Nomor Redis tergantung urutan site didaftarkan (sesudah `make setup` yang baru, `bka` bernomor 1), jadi cek dulu `make site-list` di `../fms-be`, lalu isi `SIM_SITES` sesuai hasilnya, contoh `SIM_SITES="bka:3 mbma:1 wbn:2" make e2e-stack`. Kalau nomornya salah, container simulator berhenti sendiri: lihat `docker logs fms-fe-e2e-sim-<site>`. Image lokal juga boleh: `SIM_IMAGE=nama-image:tag make e2e-stack`.

Jangan jalankan bareng tes berat lain: laptop yang kelebihan beban bikin tes gagal palsu.

## Variabel

| Variabel                                    | Bawaan                                    | Fungsi                                                                                                                   |
| ------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `BASE_URL`                                  | `http://localhost:3300`                   | Alamat aplikasi yang dites                                                                                               |
| `E2E_DATABASE_URL`                          | Postgres fms-be di `127.0.0.1:5442`       | Akun uji dan pembersihan data tes (`e2e/db.ts`), schema `core` dan schema site, cuma mau ke `127.0.0.1` atau `localhost` |
| `FMS_SITE`                                  | `bka`                                     | Site yang dites. Tes multi-site butuh site `mbma` dan `wbn` aktif                                                        |
| `DEVELOPER_PASSWORD`                        | kosong                                    | Password akun `developer` di database. Kosong berarti tes khusus developer dilewati                                      |
| `SIM_IMAGE`                                 | image simulator `sha-6c092b5` di GHCR     | Image simulator untuk `make e2e-stack`                                                                                   |
| `SIM_SITES`                                 | `mbma:1 wbn:2`                            | Site yang disimulasikan, `<site>:<nomor Redis>`                                                                          |
| `SIM_DB_HOST`, `SIM_DB_PORT`, `SIM_DB_NAME` | `host.docker.internal`, `5442`, `fms_app` | Database simulator, dilihat dari dalam container                                                                         |
| `SIM_DB_PASSWORD`                           | `fms_dev_pw`                              | Password akun `fms_site_<id>`, sama dengan `FMS_DB_PASSWORD_<ID>` di fms-be                                              |
| `SIM_REDIS_URL`                             | `redis://host.docker.internal:6390`       | Redis simulator, dilihat dari dalam container, tanpa nomor database di ujungnya                                          |

Kalau api memakai database lain, isi `SIM_DB_NAME`, `E2E_DATABASE_URL`, dan `MAPCONV_DB_NAME` (yang terakhir di fms-be)
ke database yang sama.

`site-rewrite.spec.ts` membaca file yang disimpan api. Jalankan dengan `SITE_MAPS_DIR=<path absolut fms-be>/data/local/site-maps pnpm e2e`,
supaya foldernya sama dengan folder api.

`site-map-import.spec.ts` juga butuh `make mapconv SITE=<id>` di `../fms-be`, dengan image yang sudah multi-site
(`MAPCONV_IMAGE=ghcr.io/perspective-team/perspective-fms-worker:sha-6c092b5`). Tanpa itu statusnya tetap "Menunggu" dan tesnya gagal.

## Simulator tanpa image

Jalankan langsung dari repo lama di commit `6c092b59`, di `perspective-fms/apps/simulator`, satu proses per site:

```bash
FMS_SITE=mbma FMS_REDIS_DB=1 FMS_DB_PASSWORD_MBMA=fms_dev_pw FMS_DB_HOST=127.0.0.1 FMS_DB_PORT=5442 FMS_DB_NAME=fms_app REDIS_URL=redis://127.0.0.1:6390 pnpm exec tsx src/main.ts
```

lalu `FMS_API_URL=http://127.0.0.1:4000 DEMO_PANEL_ENABLED=true pnpm dev` di sini.

## Banding tampilan dengan app lama

`e2e/visual` mengambil gambar 30 halaman dan membandingkannya dengan app lama. Cara menyiapkan data, menjalankan, dan batasnya ada di [e2e-baseline.md](e2e-baseline.md#perbandingan-tampilan-dengan-app-lama).
