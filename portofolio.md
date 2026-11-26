# Portofolio — Aplikasi Ujian Pre-Test & Post-Test

## Ringkasan
Aplikasi web ujian Pre-Test dan Post-Test (30 soal pilihan ganda) dengan dua peran: **Peserta** dan **Admin**. Soal, peserta, pengaturan sesi, hasil, dan izin ulang disimpan di **Supabase (Postgres)**; laporan akhir mengikuti format `No, NIK, Nama Peserta, Nilai Pre Test, Nilai Post Tes, Keterangan`.

## Teknologi
Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS · Supabase (`@supabase/supabase-js`) · Vercel-ready.

## Fitur
- Login peserta/admin (Auth opsi B: username=NIK/custom, verifikasi server-side via Supabase RPC).
- Admin mengaktifkan sesi Pre/Post, jadwal, memilih bank soal per sesi (bank soal di DB), dan opsi **acak urutan soal** per sesi.
- Acak soal deterministik per peserta+tes: urutan tetap saat refresh, tapi Pre-Test dan Post-Test berbeda; soal dan opsi jawaban tetap berpasangan.
- Dashboard peserta menampilkan status sesi, izin ulang, dan skor.
- Ujian: 30 soal, timer 60 menit, autosave jawaban lokal sementara, submit dinilai server-side (kunci tidak dikirim ke client).
- Hasil per soal (jawaban/kunci/benar-salah) dan laporan admin rekap + detail CSV.

## Struktur utama
- `supabase/schema.sql`, `supabase/seed.sql` — skema, RLS, seed 2 bank soal + 20 peserta + admin.
- `lib/supabase/admin.ts`, `lib/auth.ts`, `lib/db.ts` — service-role DB, session cookie, settings helper.
- `app/api/*` — login/logout/me/questions/submit/admin endpoints.
- `components/Exam.tsx` — UI ujian; scoring via `/api/submit`.
- `app/dashboard/`, `app/result/`, `app/admin/` — alur peserta dan admin.

## Setup Supabase
1. Buat project Supabase, isi `.env.local` dari `.env.local.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
   - `APP_SECRET` (random string)
2. Jalankan `supabase/schema.sql` lalu `supabase/seed.sql` di Supabase SQL Editor.
   - DB yang sudah ada: jalankan juga `supabase/migrations/20261126_add_shuffle.sql`.
3. Jalankan app:

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # pastikan NODE_ENV=production di mesin ini
npm run start
```

## Akun seed
- Peserta: username = NIK (`001`..`020`), password default `smkgo2026`.
- Admin: username `admin`, password `admin123`.

## Pengujian
- Build produksi sukses (`NODE_ENV=production npm run build`).
- Smoke test code-level: route API login/me/questions/submit/admin terdaftar; middleware proteksi route aktif.

## Catatan
- `shortcut: verifikasi HMAC session penuh dilakukan di server handler; middleware hanya decode payload untuk routing cepat.` 
- `shortcut: autosave jawaban masih di localStorage browser sebagai draft sementara; submit final dan skor ada di Supabase.`
