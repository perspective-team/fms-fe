# Merek (brand) aplikasi

Nama dan logo yang tampil di web (bar atas, login, tablet, laporan, judul tab, favicon, ikon PWA) diambil dari
satu folder di sini. Bawaan `btp` (Beyond The Pit).

Ganti merek: isi `FMS_BRAND=enigma` di `.env` fms-be, lalu restart fms-be. fms-fe tidak punya setelan merek: id merek
aktif diambil dari fms-be (`brand` di `GET /api/ui/context`), `brand.json` dibaca dari folder ini, file logonya
disajikan fms-be (`GET /api/brand/<file>`), jadi isi folder merek harus sama di kedua repo.

Urutan pilihan (diputuskan fms-be): env `FMS_BRAND` > `brand.profile` di `site.json` profil site aktif > `btp`. fms-fe
memakai `btp` kalau folder merek itu tidak ada di sini atau fms-be sedang mati.

`brand.json`:

- `name`, `short`: nama di judul tab, kop laporan, label aksesibilitas, nama PWA, pembuat file Excel.
- `mark`: logo kecil di samping nama (kop laporan, layar penutup demo).
- `logo`: logo bar atas control room dan halaman 404.
- `full`: logo besar halaman login dan tablet.
- tiap logo: `on_dark` (tema gelap), `on_light` (tema terang dan cetak), `ratio` (lebar / tinggi viewBox).
- `favicon` (SVG), `app_icon` (PNG 512 x 512).
- `intro` (opsional): animasi pembuka di /login dan /tablet, sekali per tab browser (logout tidak memutar
  lagi). `kind` = komponen di `apps/web/src/components/brand/intro.tsx` (sekarang `enigma`), `colors` dipakai
  komponen itu. BTP tanpa animasi.

Merek baru: salin folder `btp`, ganti file dan isi `brand.json`, salin juga ke
`internal/brand/data` fms-be, lalu isi `FMS_BRAND=<folder>` di fms-be.
Aplikasi Android punya nama dan ikon sendiri di APK (belum ikut config ini).
