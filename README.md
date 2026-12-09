# Jurnal Mengajar WEB Dashboard

> **Modern, Enterprise-Grade Multi-Tenant SaaS Starter Kit** dibangun dengan Next.js 16 (App Router), React 19, Supabase, Tailwind CSS v4, dan arsitektur modular yang siap diwariskan atau dikembangkan ke skala produksi.

---

## 🚀 Fitur Utama

*   **Multi-Tenancy:** Dukungan organisasi/tenant dengan isolasi data berbasis Membership & Role.
*   **Role-Based Access Control (RBAC):** Sistem perizinan dinamis (*permissions & roles*) dengan sinkronisasi otomatis dari kode ke database (`npm run db:sync-rbac`).
*   **Database Ganda & Fleksibel:** Menggunakan Supabase (PostgreSQL + RLS) sebagai default, dengan dukungan konfigurasi Prisma ORM.
*   **Multi-Provider Payment Gateway:** Siap pakai untuk pasar lokal (Indonesia) dan global:
    *   *Lokal:* Xendit, Midtrans, Mayar
    *   *Global:* Stripe, PayPal, Paddle, LemonSqueezy, Braintree
*   **Background Jobs & Antrean Terpadu:** Abstraksi fleksibel mendukung Trigger.dev v3, BullMQ (Redis), dan Vercel Cron.
*   **Sistem Notifikasi Multi-Channel:** Email (Resend, MailerSend, Nodemailer), Web Push (VAPID), dan In-App Notification.
*   **Security & Audit Log:** Pencatatan aktivitas keamanan, analisis anomali audit log, session fingerprinting, dan Cloudflare Turnstile CAPTCHA.
*   **Desain Modern:** Menggunakan Tailwind CSS v4, Radix UI, Dark/Light Mode, dan animasi berbasis `motion`.

---

## 🛠️ Tech Stack

| Kategori | Teknologi |
| :--- | :--- |
| **Framework** | [Next.js](https://nextjs.org/) 16 (App Router), React 19 |
| **Bahasa** | TypeScript 5.9 |
| **Styling** | Tailwind CSS v4, Radix UI Primitives, Lucide Icons |
| **Database & Auth** | [Supabase](https://supabase.com/) (PostgreSQL, Supabase Auth, Storage) & [Prisma](https://www.prisma.io/) |
| **Job Queue** | [Trigger.dev](https://trigger.dev/) v3 / [BullMQ](https://bullmq.io/) + Redis |
| **API & Validasi** | oRPC, Hono, Zod 4 |
| **I18n** | `next-intl` |

---

## 📋 Prasyarat Sistem

Sebelum memulai, pastikan perangkat lokal Anda telah terpasang:
*   **Node.js:** Versi `20.x` atau lebih baru
*   **npm:** Versi `10.x` atau lebih baru
*   **Instance Supabase:** Proyek Supabase aktif (cloud atau Supabase CLI lokal)
*   **Redis (Opsional):** Diperlukan jika menggunakan BullMQ untuk job queue lokal

---

## ⚡ Panduan Instalasi (Quick Start)

### 1. Klon Repositori & Pasang Dependensi
```bash
git clone <repository-url>
cd bigstarterweb
npm install
```

### 2. Konfigurasi Environment Variables
Salin file konfigurasi contoh:
```bash
cp .env.example .env
```
Buka file `.env` dan lengkapi nilai minimal berikut:
*   `NEXT_PUBLIC_APP_URL` (`http://localhost:3000`)
*   `NEXT_PUBLIC_SUPABASE_URL`
*   `NEXT_PUBLIC_SUPABASE_ANON_KEY`
*   `SUPABASE_SERVICE_ROLE_KEY`
*   `DATABASE_URL`

> Lihat panduan lengkap di [.env.example](file:///.env.example) untuk konfigurasi pembayaran, email, dan background job.

### 3. Inisialisasi Database & RBAC
Jalankan sinkronisasi permission dan role ke database Supabase:
```bash
npm run db:sync-rbac
```

*(Opsional)* Buat akun superadministrator awal secara interaktif:
```bash
npm run create:user
```

### 4. Jalankan Development Server
```bash
npm run dev
```
Buka browser di [http://localhost:3000](http://localhost:3000).

---

## 📁 Struktur Direktori Proyek

```text
bigstarterweb/
├── app/                  # Next.js App Router (Rute halaman & Server Actions)
│   ├── (auth)/           # Rute terproteksi: superadmin & user tenant
│   ├── (guest)/          # Rute landing page & publik
│   └── api/              # Route handlers (webhooks, billing, cron)
├── components/           # Komponen UI (Atomic & Composite)
│   ├── ui/               # Komponen dasar (Radix + Tailwind)
│   └── security/         # Widget keamanan (Turnstile, dll)
├── config/               # Konfigurasi aplikasi (Payment, Jobs, Site, dll)
├── docs/                 # Dokumentasi arsitektur mendalam (RBAC, Jobs, Notif)
├── hooks/                # Kumpulan React Custom Hooks
├── lib/                  # Helper utilities, formatters, klien database & auth
├── modules/              # Modul domain mandiri (RBAC engine)
├── prisma/               # Skema Prisma & berkas migrasi
├── scripts/              # Utilitas operasional & migrasi
│   ├── migrations/       # Skrip migrasi data historis
│   ├── dev-tests/        # Skrip uji coba ad-hoc selama development
│   └── README.md         # Dokumentasi daftar skrip
├── services/             # Integrasi layanan pihak ketiga (Payment, Email, Storage)
└── worker.ts             # Entry point worker BullMQ
```

---

## 📜 Perintah yang Tersedia (NPM Scripts)

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan Next.js development server pada port 3000 |
| `npm run build` | Melakukan build produksi aplikasi |
| `npm run start` | Menjalankan aplikasi hasil build produksi |
| `npm run lint` | Menjalankan ESLint untuk memeriksa kualitas kode |
| `npm run db:sync-rbac` | Menyinkronkan permission & role RBAC ke Supabase |
| `npm run create:user` | Membuat user awal / admin secara CLI |
| `npm run worker` | Menjalankan worker BullMQ lokal |
| `npm run trigger:dev` | Menjalankan Trigger.dev v3 dev session |
| `npm run audit:analyze` | Menjalankan analisis keamanan & deteksi anomali log |

---

## 📚 Dokumentasi Lanjutan

Untuk pemahaman teknis lebih mendalam saat mengembangkan atau mengelola sistem:
- [Dokumentasi RBAC](file:///docs/RBAC.md) — Alur izin, permission caching, dan role hierarchy.
- [Dokumentasi Background Jobs](file:///docs/background-jobs.md) — Konfigurasi provider antrean dan penjadwalan cron.
- [Dokumentasi Notifikasi](file:///docs/notifications.md) — Konfigurasi template email, web-push, dan adapter notifikasi.
- [Petunjuk Scripts](file:///scripts/README.md) — Rincian skrip di direktori `scripts/`.

---

## 🛡️ Lisensi & Hak Cipta
Hak cipta milik pengembang. Kode disiapkan sebagai template starter kit modular.