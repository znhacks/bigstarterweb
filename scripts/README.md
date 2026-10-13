# Petunjuk Scripts BigStarter

Direktori ini berisi skrip utilitas operasional, migrasi data, dan pengujian internal.

## 1. Skrip Inti (Core Production & Operasional)
Skrip berikut berada di root direktori `scripts/` dan terintegrasi langsung dengan `package.json`:

| Skrip | Perintah npm | Deskripsi |
| :--- | :--- | :--- |
| `sync-rbac.ts` | `npm run db:sync-rbac` | Menyinkronkan daftar permission dan role RBAC dari kode sumber ke database Supabase. Wajib dijalankan saat deploy/update role. |
| `create-user.ts` | `npm run create:user` | Membuat user awal / administrator secara interaktif menggunakan Supabase Admin Auth. |
| `register-schedules.ts` | `npm run jobs:register-schedules` | Mendaftarkan cron schedule job ke provider background job yang aktif (Trigger.dev / BullMQ / Vercel). |
| `audit-analyzer.ts` | `npm run audit:analyze` | Menjalankan analitik dan deteksi anomali pada security & audit log. Juga dipanggil oleh route cron `/api/cron/audit-analyzer`. |

---

## 2. Migrasi Data (`scripts/migrations/`)
Skrip satu kali pakai (one-off) untuk migrasi skema atau data historis:
* `migrate-auth-and-profiles.mjs` - Migrasi data auth ke tabel profile tenant.
* `migrate-data.mjs` - Migrasi data relasional umum.
* `migrate-plans-and-saas.mjs` - Inisialisasi/migrasi tier langganan dan paket SaaS.
* `migrate-profiles-and-memberships.mjs` - Migrasi profil pengguna ke membership organisasi.
* `prepare-migration-sql.mjs` - Helper pembuat SQL script migrasi.
* `backfill-transactions.ts` - Backfill status riwayat transaksi lama.
* `inspect-schema.mjs` - Menginspeksi tabel database secara programatis.

---

## 3. Pengujian Manual & Dev Tools (`scripts/dev-tests/`)
Kumpulan script ad-hoc untuk memverifikasi fitur tertentu selama pengembangan lokal:
* `test-login.mjs` & `test-signup.mjs` - Verifikasi alur autentikasi langsung via API.
* `test-audit.ts` - Pengujian event logging audit security.
* `test-billing-plans-api.mjs` - Verifikasi endpoint billing & rencana harga.
* `test-storage-upload.mjs` - Pengujian upload file ke Supabase Storage.
* `test-official-cities.mjs` / `test-clean-cities.mjs` / `test-frontend-kecamatan-fetch.mjs` - Helper pengujian data master wilayah/daerah.
* `recreate-clean-users.mjs` & `recreate-users-via-auth-admin.mjs` - Reset user dummy untuk lingkungan staging/lokal.
