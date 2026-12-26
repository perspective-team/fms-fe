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

Catatan untuk fms-be, belum diperbaiki:

- `internal/i18n/data.go`: pola `^Pindahkan (.+) dari (\S+) ke (\S+)` punya bug yang sama untuk nama fleet berisi spasi.
- Request yang dibatalkan browser dicatat sebagai `ERROR` dan status 500 (`context canceled`), misalnya
  `GET /api/site/geofences` dan `GET /api/site/trail`.
