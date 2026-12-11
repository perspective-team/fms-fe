# Baseline e2e dari app lama

Hasil Playwright suite `e2e/` terhadap app lama `perspective-fms` (`localhost:3200`, simulator live). Ini patokan
Gerbang 6E: spec yang lulus di sini harus lulus juga terhadap fms-be.

## Hasil

| Run | Lulus | Gagal | Dilewati | Catatan |
| --- | --- | --- | --- | --- |
| 1 | 89 | 3 | 8 | gagal: `assignment.spec.ts` (2 kasus), `operators.spec.ts` |
| 2 | belum lengkap | belum lengkap | belum lengkap | log `output/baseline-run2.log` baru sampai tes 37 dari 101 saat ditulis |

## Run 2 sampai tes 37

- Gagal: `assignment.spec.ts:52` DT-103 kartu fleet (1280 dan 393), `i18n.spec.ts:86` semua layar control room berbahasa Inggris (2,4 menit).
- Dilewati: 7 kasus `access.spec.ts` dan `activity.spec.ts` grup developer (butuh akun developer).
- Sisanya (tes 38 sampai 101) belum ada hasilnya. Tabel di atas diisi lagi kalau run 2 selesai.

## Gagal yang dicurigai flaky

| Spec | Run 1 | Run 2 | Dugaan |
| --- | --- | --- | --- |
| `assignment.spec.ts:52` DT-103 (1280, 393) | gagal | gagal | gagal dua kali, jadi kemungkinan bukan flake. Tergantung posisi DT-103 di simulator live, perlu dicek |
| `operators.spec.ts` | gagal | belum ada | belum bisa dinilai |
| `i18n.spec.ts:86` layar control room EN | lulus | gagal | kemungkinan flake: lewat semua layar dan habis waktu (2,4 menit) saat simulator jalan |

## Catatan fms-be

`fleet-setting.spec.ts` lulus di app lama tapi gagal di fms-be ("Halaman gagal dimuat"), karena parity fms-be masih
dikunci ke app lama `09a6923`. Catch-up fms-be ke `1b7ae31` sedang dikerjakan.
