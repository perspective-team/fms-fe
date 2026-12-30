# Tes e2e

Kembali ke [README](../README.md). Hasil yang sudah pernah dijalankan ada di [e2e-baseline.md](e2e-baseline.md).

Tes Playwright di `e2e/` membuka aplikasi sungguhan, jadi `fms-be`, simulator, dan `fms-fe` harus sudah jalan.

> Isi multi-site (`6c092b59`) belum dites e2e. `make e2e-stack` masih menyalakan simulator satu site dan disesuaikan sesudah fms-be multi-site siap.

## Cara jalan

1. Di `../fms-be`: `make dev`.
2. Di sini: `make e2e-stack` (simulator, lalu `pnpm dev` dengan Demo Panel).
3. Di terminal lain: `pnpm e2e`. Satu file saja: `pnpm e2e e2e/smoke.spec.ts`.
4. Selesai: `make e2e-stack-down` menghapus container simulator (`fms-fe-e2e-sim`). `fms-be` dan demo lama tidak disentuh.

Pertama kali di laptop baru, unduh browsernya dulu: `pnpm exec playwright install chromium`.

`make e2e-stack` menjalankan simulator lama (image `SIM_IMAGE`, bawaan `ghcr.io/perspective-team/perspective-fms-simulator:latest`)
ke Postgres 5442 dan Redis 6390 milik fms-be. Image lokal juga boleh: `SIM_IMAGE=nama-image:tag make e2e-stack`.

Jangan jalankan bareng tes berat lain: laptop yang kelebihan beban bikin tes gagal palsu.

## Variabel

| Variabel             | Bawaan                               | Fungsi                                                                                                                   |
| -------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `BASE_URL`           | `http://localhost:3300`              | Alamat aplikasi yang dites                                                                                               |
| `E2E_DATABASE_URL`   | Postgres fms-be di `127.0.0.1:5442`  | Akun uji dan pembersihan data tes (`e2e/db.ts`), schema `core` dan schema site, cuma mau ke `127.0.0.1` atau `localhost` |
| `FMS_SITE`           | `bka`                                | Site yang dites. Tes multi-site butuh site `mbma` dan `wbn` aktif                                                        |
| `DEVELOPER_PASSWORD` | kosong                               | Password akun `developer` di database. Kosong berarti tes khusus developer dilewati                                      |
| `SIM_IMAGE`          | image simulator `latest` di GHCR     | Image simulator untuk `make e2e-stack`                                                                                   |
| `SIM_DATABASE_URL`   | `fms` di `host.docker.internal:5442` | Database simulator, dilihat dari dalam container                                                                         |
| `SIM_REDIS_URL`      | db 0 di `host.docker.internal:6390`  | Redis simulator, dilihat dari dalam container                                                                            |

Kalau api memakai database lain, isi `SIM_DATABASE_URL`, `E2E_DATABASE_URL`, dan `MAPCONV_DATABASE_URL` (yang terakhir di fms-be)
ke database yang sama.

`site-map-import.spec.ts` juga butuh `make mapconv` di `../fms-be`.

## Simulator tanpa image

Belum berlaku untuk `perspective-fms` `6c092b59` (multi-site): simulatornya wajib diberi `FMS_SITE` dan `FMS_REDIS_DB` (1 sampai 15). Bagian ini disesuaikan sesudah `fms-be` multi-site siap.

Jalankan langsung dari repo lama, di `perspective-fms/apps/simulator`:

```bash
DATABASE_URL=postgres://fms:fms_dev_pw@127.0.0.1:5442/fms?sslmode=disable REDIS_URL=redis://127.0.0.1:6390/0 pnpm exec tsx src/main.ts
```

lalu `FMS_API_URL=http://127.0.0.1:4000 DEMO_PANEL_ENABLED=true pnpm dev` di sini.

## Banding tampilan dengan app lama

`e2e/visual` mengambil gambar 30 halaman dan membandingkannya dengan app lama. Cara menyiapkan data, menjalankan, dan batasnya ada di [e2e-baseline.md](e2e-baseline.md#perbandingan-tampilan-dengan-app-lama).
