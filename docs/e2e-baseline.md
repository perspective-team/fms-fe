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

Update 25 Des 2026: fms-be sudah disusulkan ke `2258cc9e` di branch lokal (belum di-push), e2e belum diulang.
