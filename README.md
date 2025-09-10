# Web Admin GSuite (almukmin.sch.id)

Aplikasi Next.js (React) untuk registrasi publik dan verifikasi admin dalam pembuatan akun Google Workspace domain `@almukmin.sch.id`. Desain simple, notifikasi via WhatsApp (DripSender), password sementara mudah dibaca (dua kata digabung), dan OU default `/public`.

## Fitur Utama
- Public Register: Nama depan, nama belakang, username, nomor WhatsApp. Domain fixed `@almukmin.sch.id` (tanpa dropdown).
- Validasi mudah: captcha sederhana + rate limit; nomor WA dinormalisasi ke `62...` saat kirim ke DripSender.
- Realtime username availability: cek apakah `username@almukmin.sch.id` sudah dipakai.
- Admin Dashboard: daftar request, tombol Accept/Decline per request (juga tersedia via link WA token sekali pakai).
- Accept: buat user di Google Workspace (OU `/public`), password sementara 2 kata gabung, wajib ganti password saat login pertama.
- Decline: kirim WA ke user bahwa request ditolak.

## Arsitektur Singkat
- Next.js App Router (Node runtime) + Tailwind, siap deploy di Vercel Free.
- API Routes serverless: register, username-check (realtime), admin accept, admin decline.
- Google Admin SDK dengan Service Account + Domain-Wide Delegation (impersonate admin).
- DripSender untuk kirim pesan WhatsApp ke user dan admin.
- Vercel Postgres (Neon) + Prisma untuk menyimpan requests, tokens, audit log.

## Alur
1. Pengguna submit form publik → request tersimpan status `pending`.
2. Sistem kirim WA ke user (konfirmasi) dan ke admin (notif + link Accept/Decline).
3. Admin Accept → sistem buat akun Google, generate password 2 kata gabung, set OU `/public`, `changePasswordAtNextLogin=true` → kirim WA ke user berisi email + password sementara.
4. Admin Decline → sistem update status → kirim WA penolakan ke user.

## Validasi & Keamanan
- Captcha sederhana (Turnstile/hCaptcha atau math captcha) di form publik.
- Rate limit per IP/WA/Email (contoh 3/hari).
- Token tindakan admin (Accept/Decline) sekali pakai, hashed di DB, expiry 48 jam.
- Password sementara tidak disimpan di DB/log (hanya dikirim ke user via WA).

## Variabel Lingkungan
Lihat `.env.example` untuk daftar lengkap. Nilai penting:

- GOOGLE_PROJECT_ID
- GOOGLE_CLIENT_EMAIL (Service Account)
- GOOGLE_PRIVATE_KEY (escape baris dengan benar)
- GOOGLE_WORKSPACE_IMPERSONATE_EMAIL (admin)
- DEFAULT_OU_PATH=/public
- ALLOWED_DOMAIN=almukmin.sch.id
- NEXT_PUBLIC_ALLOWED_DOMAIN=almukmin.sch.id
- DRIPSENDER_API_KEY
- DRIPSENDER_BASE_URL (opsional)
- ADMIN_WHATSAPP (opsional WA admin notifikasi)
- TURNSTILE_SITE_KEY / TURNSTILE_SECRET (atau HCAPTCHA_*)
- NEXTAUTH_URL / NEXTAUTH_SECRET (untuk admin dashboard)
- ADMIN_EMAIL / ADMIN_PASSWORD (untuk NextAuth Credentials sederhana)
- DATABASE_URL (Vercel Postgres/Neon)
- DEFAULT_TEMP_PASSWORD (opsional override password generator)

## Pengembangan Lokal
1. Clone & install dependencies: `npm i`
2. Salin `.env.example` ke `.env.local` dan isi semua variabel.
3. Jalankan DB & Prisma migrate: `npx prisma migrate dev`
4. Jalankan dev server: `npm run dev`

## Deployment (Vercel)
1. Hubungkan repo ke Vercel.
2. Set semua env di Vercel Project Settings.
3. Deploy. Pastikan fungsi serverless berjalan di Node runtime (bukan Edge).

## Catatan Implementasi
- Username-check realtime memanggil Admin SDK (fallback mock bila env belum siap) dengan debounce client-side.
- Password generator: dua kata kamus huruf kecil, jika <8 karakter ditambah digit hingga 8.
- Nomor WA dinormalisasi ke format `62` saat pengiriman (misal `08xxxx` → `628xxxx`).
- Admin dashboard dan API admin dilindungi NextAuth (Credentials). Alternatif SSO bisa ditambahkan nanti.
- Rate limit register: max 3/hari per WA atau username.

## Lisensi
Internal use untuk almukmin.sch.id.


