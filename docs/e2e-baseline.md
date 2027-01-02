# Baseline e2e dari app lama

Hasil Playwright suite `e2e/` terhadap app lama `perspective-fms` (`localhost:3200`, simulator live). Ini patokan
Gerbang 6E: spec yang lulus di sini harus lulus juga terhadap fms-be.

## Hasil

| Run | Lulus | Gagal | Dilewati | Catatan                                                                                                                                 |
| --- | ----- | ----- | -------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 89    | 3     | 8        | gagal: `assignment.spec.ts` (2 kasus), `operators.spec.ts`                                                                              |
| 2   | 88    | 5     | 8        | 16,3 menit, log `output/baseline-run2.log`; gagal: `assignment.spec.ts` (2), `operators.spec.ts`, `i18n.spec.ts:86`, `smoke.spec.ts:48` |

Run 2 punya satu tes lebih banyak dari run 1: `smoke.spec.ts:48` "sesi dicabut" (Task 8). Tes ini menguji perilaku
baru fms-fe (`loginRedirect`) yang memang tidak ada di app lama, jadi gagal di sini wajar dan wajib lulus di fms-be.
Dilewati di kedua run: kasus grup developer `access.spec.ts` dan `activity.spec.ts` (butuh akun developer).

## Gagal yang dicurigai flaky

| Spec                                       | Run 1 | Run 2 | Dugaan                                                                                                |
| ------------------------------------------ | ----- | ----- | ----------------------------------------------------------------------------------------------------- |
| `assignment.spec.ts:52` DT-103 (1280, 393) | gagal | gagal | gagal dua kali, jadi kemungkinan bukan flake. Tergantung posisi DT-103 di simulator live, perlu dicek |
| `operators.spec.ts:22`                     | gagal | gagal | gagal dua kali, kemungkinan bukan flake; perlu dicek                                                  |
| `i18n.spec.ts:86` layar control room EN    | lulus | gagal | kemungkinan flake: lewat semua layar dan habis waktu (2,4 menit) saat simulator jalan                 |

## Catatan fms-be

`fleet-setting.spec.ts` lulus di app lama tapi gagal di fms-be ("Halaman gagal dimuat"), karena parity fms-be masih
dikunci ke app lama `09a6923`. Catch-up fms-be ke `1b7ae31` sedang dikerjakan.

Update 25 Des 2026: fms-be sudah disusulkan ke `2258cc9e` di branch lokal (belum di-push).

## Hasil terhadap fms-be, 26 Des 2026

fms-fe `feat/catchup-2258cc9`, api dan worker fms-be `2a4ac12`, database baru `fms_e2e_fe` (seed bka), simulator lama
(image 12 Des), `mapconv` jalan.

| Run | Lulus | Gagal | Dilewati | Catatan                                                                                               |
| --- | ----- | ----- | -------- | ----------------------------------------------------------------------------------------------------- |
| 1   | -     | 4     | -        | dihentikan di tes ke-71 dari 102: Postgres restart karena laptop kelebihan beban                      |
| 2   | 93    | 1     | 8        | 22,7 menit; gagal: `site.spec.ts:208` (jejak 24 jam lebih dari 13 detik saat load 90), ulang 3x lulus |

Gagal di run 1: `site-map-import.spec.ts` (2 kasus, `mapconv` belum jalan), `operators.spec.ts:22` (tes belum tahu daftar
menampilkan 50 kartu dulu; tes dibetulkan), `i18n.spec.ts:86` (saran dispatch tidak diterjemahkan kalau nama fleet
berisi spasi; dibetulkan di `lib/i18n/en.ts`). Semuanya lulus di run 2, juga `assignment.spec.ts` dan
`fleet-setting.spec.ts` yang dulu gagal. Yang dilewati sama dengan baseline (butuh akun developer).

### Putaran 27 Des 2026

`pnpm build` dari `fc534e8`, api dan worker fms-be `2a4ac12`, database baru tiap putaran, akun developer aktif. 25 yang
dilewati = `e2e/visual` (dijalankan terpisah, lihat bawah).

| Run | Lulus | Gagal | Dilewati | Catatan                                                               |
| --- | ----- | ----- | -------- | --------------------------------------------------------------------- |
| 3   | 101   | 1     | 25       | 9,7 menit; gagal: `shifts.spec.ts` (developer, dulu selalu dilewati)  |
| 4   | 101   | 1     | 25       | 6,9 menit; gagal: `assignment.spec.ts` DT-103 (393)                   |
| 5   | 101   | 1     | 25       | 6,7 menit; gagal: `tablet-signs.spec.ts:32`, lulus di run 2, 3, dan 4 |

Tidak ada putaran yang hijau semua sekaligus, tapi setiap tes lulus minimal sekali dan tidak ada yang gagal karena aplikasi:

- `shifts.spec.ts`: label isian wajib berakhir dengan `*`, tes mencari teks persis. Tes dibetulkan, ulang 3x lulus.
- `assignment.spec.ts` DT-103: Demo reset melepas truk lewat simulator sekitar 1 detik kemudian, dan P2H yang masuk di jeda
  itu statusnya tertimpa. Tes sekarang menunggu, ulang 20x lulus (10x tiap lebar).
- `tablet-signs.spec.ts:32`: masih flaky. Tes butuh DT-103 di rutenya, padahal tes lain sebelumnya bisa mengirimnya ke
  workshop. Diulang di database yang sama tanpa Demo reset gagal 5x, karena truk tetap ditahan di luar rute.

Catatan untuk fms-be, sudah diperbaiki di fms-be #48 (27 Des, belum ikut dites di sini):

- `internal/i18n/data.go`: pola `^Pindahkan (.+) dari (\S+) ke (\S+)` punya bug yang sama untuk nama fleet berisi spasi.
- Request yang dibatalkan browser dicatat sebagai `ERROR` dan status 500 (`context canceled`), misalnya
  `GET /api/site/geofences` dan `GET /api/site/trail`.

## Multi-site, 31 Des 2026

fms-fe `feat/catchup-6c092b5` lewat `pnpm dev`, database baru `fms_e2e_6c09` (bka, mbma, wbn), simulator `sha-6c092b5` per
site. 30 yang selalu dilewati = `e2e/visual` (dijalankan terpisah, lihat bawah).

| Run | fms-be    | Lulus | Gagal | Dilewati | Catatan                                                            |
| --- | --------- | ----- | ----- | -------- | ------------------------------------------------------------------ |
| 1   | `2c1acb7` | 159   | 6     | 30       | 22,1 menit                                                         |
| 2   | `9c02c65` | 164   | 0     | 31       | 18,2 menit, database yang sama; `reports.spec.ts:45` ikut dilewati |

Gagal di run 1:

- `tv.spec.ts:76`: fms-be tidak memperpanjang sesi di bacaan pertama sesudah login, diperbaiki di fms-be `9c02c65`.
- `site-map-import.spec.ts` (2): `mapconv` belum jalan.
- `multi-site.spec.ts` (2) dan `units.spec.ts:75`: tes bertindak sebelum halaman siap. Tes dibetulkan, ulang 4x lulus.

`reports.spec.ts:45` di run 2 menghitung baris sebelum data 30 hari datang lalu melewati dirinya sendiri. Tes dibetulkan.

## Perbandingan tampilan dengan app lama

`e2e/visual/pages.spec.ts` mengambil gambar semua halaman, `e2e/visual/compare.mjs` membandingkan dua folder gambar dan
membuat laporan HTML. Tanpa `SCREENS_DIR` spec ini dilewati, jadi `pnpm e2e` biasa tidak terpengaruh.

Dua app harus memakai data yang sama dan jam yang dikunci, tanpa worker dan simulator:

1. Dua database baru, masing-masing `fmsctl site add <id> --now 2026-12-03T02:00:00Z` (jalankan dari folder fms-be). Jangan pakai
   database yang sudah ada. Nyalakan Masuk cepat (`core.app_setting.quick_login_enabled`) di keduanya, kalau tidak login ditolak.
2. Redis: `sim:clock` berisi `simTime` yang sama dengan `paused 1`, dan `live:*` dari `parity/live-fixture.json` fms-be.
   Satu server Redis per app (nomor di dalamnya milik site). Isi sesudah seed, karena seed membersihkan state live di Redis.
3. App lama: image `ghcr.io/perspective-team/perspective-fms-web:sha-6c092b5`. App baru: api fms-be dan hasil
   `pnpm build`.

```bash
SCREENS_DIR=output/visual/old BASE_URL=http://localhost:3391 pnpm e2e e2e/visual
SCREENS_DIR=output/visual/new BASE_URL=http://localhost:3301 pnpm e2e e2e/visual
node e2e/visual/compare.mjs output/visual/old output/visual/new
```

Batasnya 0,5% piksel per halaman. Kanvas peta dan video kamera disembunyikan karena selalu berubah, jadi isinya tidak dibandingkan di sini.

Isi juga `DEVELOPER_PASSWORD` kalau akun developer ada di kedua database, karena halaman `activity`, `sites`, `users`, dan `tv` dibuka sebagai developer.
`SCREENS_NOW` (bawaan `2026-12-03T02:00:00Z`, harus sama dengan `--now` dan `sim:clock`) dan `SCREENS_UNIT` (bawaan `DT-101`) bisa diganti.

Hasil 31 Des 2026, app lama `6c092b59` dan fms-fe `3fb446ea` dengan api fms-be `9c02c65`, site bka dan mbma: 30 halaman, semuanya
di bawah batas. `fuel` 0,042%, `activity` 0,002%, 28 lainnya 0,000%. Kartu `/tv` kosong di dua sisi karena tidak ada simulator.

Hasil 27 Des 2026, app lama `2258cc9e` dan fms-fe `fc534e8` dengan api fms-be `2a4ac12`: 25 halaman, semuanya di bawah batas.
23 halaman 0,000%. `activity` 0,019% karena jam login tesnya memang beda, `units` 0,003% karena teks judul dua kolom bergeser
kurang dari satu piksel. Yang tidak tercakup: isi peta, dialog, tab selain tab pertama, tema terang, bahasa Inggris, layar
kecil, dan layar tablet sesudah unit dipilih.

## Isi 6b171c2 terhadap fms-be, 3 Jan 2027

fms-fe `feat/catchup-dev-0102` lewat `pnpm dev`, fms-be `5ef3f0a` (`feat/catchup-6b171c2`), database baru `fms_e2e_6b17` (bka, mbma,
wbn), simulator dan mapconv `sha-6c092b5`: **174 lulus, 0 gagal, 30 dilewati** (`e2e/visual`), 26,4 menit, tidak ada jawaban 5xx.
Sebelumnya `export.spec.ts` gagal 7 dari 7: `exceljs` menolak file dari fms-be, diperbaiki di fms-be `5ef3f0a`.

## Isi 6b171c2, 2 Jan 2027 (terhadap app lama)

fms-fe `feat/catchup-dev-0102` (`pnpm build`) ke app lama `6b171c2` yang diberi dua alamat jembatan (`/api/ui/context` dan
`/api/p2h-doc/{token}`), karena waktu itu fms-be belum punya alamatnya. Database baru bka, mbma, wbn. Ini membuktikan layar dan bentuk
API, bukan fms-be.

| Run | Spec                                      | Lulus | Gagal | Tidak jalan | Catatan                                                                |
| --- | ----------------------------------------- | ----- | ----- | ----------- | ---------------------------------------------------------------------- |
| 1   | `export`, `p2h-approval`                  | 8     | 0     | 0           | `p2h-approval` lulus sesudah `e2e/db.ts` dibetulkan                    |
| 2   | sisanya, dua kelompok bersamaan           | 149   | 7     | 8           | satu database dipakai dua kelompok, load laptop sampai 42              |
| 3   | 6 file yang gagal di run 2, satu kelompok | 35    | 1     | 0           | gagal: `smoke.spec.ts:62`, app lama tidak bisa mencabut cookie (wajar) |

Tidak dijalankan: `site-map-import.spec.ts` (butuh mapconv) dan `e2e/visual`.
