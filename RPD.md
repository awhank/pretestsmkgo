# RPD — Aplikasi Ujian Pre-Test & Post-Test

**Tujuan:** menyediakan aplikasi ujian berbasis web untuk 30 soal pilihan ganda (7 klaster) yang dipakai dua kali — Pre-Test dan Post-Test — dengan laporan nilai akhir sesuai template.

## Fase 1 — Analisis Kebutuhan & Persiapan Data
- Sumber soal dan kunci jawaban: `Naskah Soal Pre.docx` → `data/questions.ts` (30 soal + `ANSWER_KEY`).
- Sumber peserta: `daftar nama peserta.xlsx` → `data/participants.ts` (20 peserta, NIK `001`–`020`).
- Format laporan: `format output laporan akhir.xlsx` → kolom `No`, `NIK`, `Nama Peserta`, `Nilai Pre Test`, `Nilai Post Tes`, `Keterangan`.
- **Status: Selesai**

## Fase 2 — Perancangan Arsitektur & Antarmuka
- Next.js 14 App Router, TypeScript, Tailwind CSS; tanpa database eksternal (data disimpan di `localStorage` browser).
- Rute: `/`, `/login`, `/dashboard`, `/test/pre`, `/test/post`, `/result/[id]`, `/admin`, `/admin/report`, `/api/submit`.
- **Status: Selesai**

## Fase 3 — Implementasi Alur Ujian
- Login peserta (NIK + nama) dan login admin (checkbox di `/login`).
- Ujian 30 soal, timer 60 menit, navigasi soal, jawaban tersimpan otomatis.
- Penilaian otomatis dari `ANSWER_KEY`; Post-Test only setelah Pre-Test selesai; pengulangan ujian mengganti nilai terakhir.
- Halaman hasil menampilkan skor dan per-soal benar/salah.
- **Status: Selesai**

## Fase 4 — Implementasi Laporan Akhir
- Panel admin menampilkan rekap 20 peserta dengan 6 kolom sesuai template.
- Aturan `Keterangan`: `Lulus` jika Post-Test ≥ 75; `Perlu Bimbingan` jika < 75 dan naik dari Pre-Test; jika tidak, `Tidak Ada Perbaikan`.
- Ekspor CSV `laporan-nilai-akhir.csv`; `/admin/report` dialihkan ke panel admin.
- **Status: Selesai**

## Fase 5 — Pengujian & Kesiapan Deployment
- `npm run build` sukses (11 rute, 0 error prerender).
- Smoke test: 8 rute mengembalikan HTTP 200; `POST /api/submit` mengembalikan 200.
- Konfigurasi siap untuk Vercel (`next build` dengan `NODE_ENV=production`).
- **Status: Selesai**

## Catatan
`shortcut: hasil ujian hanya tersimpan di browser masing-masing, belum tersinkron ke server; upgrade ke database sebelum dipakai lintas perangkat. Password supabase nK9e33LXODQEOa1l`
