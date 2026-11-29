# Deployment — Panel Jurnal Mengajar

Pipeline: GitLab CI (runner tag `server5`) → build di container → rsync artifact → PM2 reload di LXC `192.168.1.210`.

Aplikasi berjalan di **port 3000** pada LXC tersendiri (terpisah dari LXC UmrahQu), sebagai user `www` di bawah PM2 cluster mode.

---

## 1. Variabel GitLab CI/CD

**Settings → CI/CD → Variables.** Centang *Protected* untuk semua, dan *Masked* untuk yang bertanda 🔒.

### Wajib

| Variable | Tipe | Contoh | Keterangan |
|---|---|---|---|
| `DEPLOY_SSH_KEY` | File | — | Private key ed25519 tanpa passphrase untuk `root@192.168.1.210` |
| `DEPLOY_KNOWN_HOSTS` | File | — | Output `ssh-keyscan 192.168.1.210` |
| `NEXT_PUBLIC_APP_URL` | Variable | `https://panel.domain.id` | Dipakai CSP, redirect auth, dan link email |
| `NEXT_PUBLIC_SUPABASE_URL` | Variable | `https://xxx.supabase.co` | Juga dibaca `next.config.ts` saat build |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Variable 🔒 | — | |
| `SUPABASE_SERVICE_ROLE_KEY` | Variable 🔒 | — | Server-side saja |
| `DATABASE_URL` | Variable 🔒 | `postgresql://...` | |

`DEPLOY_HOST`, `DEPLOY_PATH`, `APP_PORT`, `NODE_BIN`, `PM2_BIN` sudah di-hardcode di `.gitlab-ci.yml`. Kalau pindah server, ubah di sana (bukan di Variables) agar satu sumber kebenaran.

### Opsional

Kosong = tidak ditulis ke `.env.production.local` dan fitur terkait nonaktif. Nama variabelnya ada di blok `.env-generator`.

- **Database/storage:** `DATABASE_PROVIDER`, `STORAGE_PROVIDER`, `WEBHOOK_SECRET`
- **Supabase Jurnal Mengajar** (client terpisah): `NEXT_PUBLIC_JURNALMENGAJAR_SUPABASE_URL`, `NEXT_PUBLIC_JURNALMENGAJAR_SUPABASE_ANON_KEY`, `JURNALMENGAJAR_SUPABASE_SERVICE_ROLE_KEY`
- **Background jobs:** `BACKGROUND_JOBS_PROVIDER`, `TRIGGER_PROJECT_REF`, `TRIGGER_SECRET_KEY`, `REDIS_URL`, `JOBS_QUEUE_NAME`, `CRON_SECRET`, `JOBS_SECRET`, `JOBS_BASE_URL`
- **Email/push:** `MAIL_PROVIDER`, `RESEND_API_KEY`, `MAILERSEND_API_KEY`, `MAILERSEND_SENDER_EMAIL`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `NEXT_PUBLIC_ENABLED_NOTIFICATION_CHANNELS`
- **Payment:** `NEXT_PUBLIC_ENABLE_PURCHASE`, `NEXT_PUBLIC_ENABLED_PAYMENT_PROVIDERS`, `NEXT_PUBLIC_ACTIVE_PAYMENT_PROVIDER`, `XENDIT_*`, `MIDTRANS_*`, `STRIPE_*`, `PAYPAL_*`, `PADDLE_*`, `LEMONSQUEEZY_*`, `MAYAR_*`, `BRAINTREE_*`
- **Kurs:** `EXCHANGERATE_API_KEY`, `EXCHANGE_RATE_CACHE_TTL`, `HARDCODED_USD_TO_IDR_RATE`
- **Security/analytics:** `NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY`, `CLOUDFLARE_TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_GA_KEY`
- **Notifikasi pipeline:** `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`

---

## 2. Penyiapan LXC (sekali)

```sh
# 1. Direktori aplikasi
mkdir -p /www/wwwroot/Panel-Jurnal-Mengajar
chown www:www /www/wwwroot/Panel-Jurnal-Mengajar

# 2. Node + PM2 harus tersedia untuk user www
sudo -u www /www/server/nvm/versions/node/v24.21.0/bin/node -v
sudo -u www /www/server/nvm/versions/node/v24.21.0/bin/pm2 list

# 3. Kunci publik CI untuk SSH
#    (public key pasangan dari DEPLOY_SSH_KEY)
vim /root/.ssh/authorized_keys
```

Pastikan `NODE_BIN` / `PM2_BIN` di `.gitlab-ci.yml` cocok dengan hasil `nvm which 24` di LXC tersebut. Kalau versi node berbeda, ubah kedua variabel itu sekaligus.

### Reverse proxy

Arahkan aaPanel / Nginx Proxy Manager ke `127.0.0.1:3000`:

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
}
```

`X-Forwarded-Proto` wajib: `next.config.ts` memasang HSTS dan CSP produksi, dan redirect Supabase auth memakai URL absolut.

---

## 3. Alur pipeline

| Stage | Job | Blocking | Isi |
|---|---|---|---|
| install | `install` | ya | `npm ci` + `npx prisma generate`, artifact `node_modules/` |
| lint | `lint` | **tidak** | `next lint` / `eslint .` bila flat config sudah ada |
| typecheck | `typecheck` | **tidak** | `tsc --noEmit` |
| test | `test` | **tidak** | `tsx --test lib/**/*.test.ts` |
| build | `build` | ya | generate env → `next build` → validasi `.next/BUILD_ID` |
| deploy | `deploy` | ya | rsync → PM2 reload → health gate → `pm2 save` |
| notify | `notify-*` | tidak | Telegram |

Semua job hanya jalan di branch `main`. Untuk menjalankan manual: **CI/CD → Pipelines → Run pipeline**.

### Kenapa lint/typecheck/test non-blocking

`package.json` masih memakai `"lint": "next lint"`, padahal perintah itu **dihapus di Next.js 16** dan `next build` tidak lagi menjalankan lint. Repo juga memakai ESLint 9 (butuh `eslint.config.mjs` flat config) sementara konfigurasi yang ada masih `.eslintrc` legacy, dengan `eslint-config-next` masih v15.

Rencana pengetatan:

1. `npx @next/codemod@canary next-lint-to-eslint-cli .` → menghasilkan `eslint.config.mjs` + script `lint: "eslint ."`
2. Naikkan `eslint-config-next` ke v16
3. Bereskan temuan, lalu **hapus `allow_failure: true`** di job `lint`, `typecheck`, dan `test`

---

## 4. Gerbang kualitas deploy

Deploy dianggap gagal kalau salah satu ini tidak terpenuhi — supaya pipeline tidak pernah hijau untuk app yang mati:

1. **Build ID cocok.** `build` menulis `.next/.ci-build-sha` = `$CI_COMMIT_SHORT_SHA`; `deploy` membandingkannya dengan `cat $DEPLOY_PATH/.next/.ci-build-sha`. Mencegah "deploy sukses" padahal `.next` lama yang terpakai.
2. **Port guard.** Kalau `:$APP_PORT` sudah listen tapi PM2 tidak punya app `Panel-Jurnal-Mengajar`, deploy gagal. Ini menangkap kasus proses lain (mis. app tetangga) menjawab health check sehingga terlihat sehat padahal bukan build kita.
3. **Health check** 12×5s ke `http://127.0.0.1:3000/`, dijalankan sebagai user `www`.
4. **Guard aset statis** ke `/logo.png` — homepage bisa balik 200 walau `public/` tidak tersaji.
5. **`pm2 save`** supaya daftar proses bertahan setelah reboot.

Kalau gagal di langkah 3 atau 4, log 40 baris terakhir dari PM2 otomatis dicetak ke job log.

---

## 5. Rollback

Pipeline menyimpan artifact `.next` + `node_modules` per pipeline (`expire_in: 1 hour`). Untuk kembali ke commit sebelumnya:

**Cara cepat (tanpa CI):**

```sh
cd /www/wwwroot/Panel-Jurnal-Mengajar
sudo -u www /www/server/nvm/versions/node/v24.21.0/bin/pm2 logs Panel-Jurnal-Mengajar --lines 100
# perbaiki di branch main lalu jalankan ulang pipeline
```

**Cara bersih (lewat CI):**

1. Revert commit di `main`:
   ```sh
   git revert --no-edit <sha-yang-bermasalah>
   git push origin main
   ```
2. Pipeline otomatis membangun dan mendeploy versi hasil revert.

Tidak ada rollback image karena deploy berbasis rsync: state di server selalu = commit terakhir yang pipeline-nya hijau.

---

## 6. Catatan operasional

- **Worker BullMQ (`worker.ts`) tidak ikut pipeline ini.** Kalau `BACKGROUND_JOBS_PROVIDER=bullmq` dipakai di produksi, tambahkan app kedua di `ecosystem.config.js` (`script: tsx worker.ts`) beserta proses PM2 terpisah.
- **`npx prisma generate` wajib** di job `install` karena `lib/prisma-audit.ts` dan `services/databases/prisma.ts` meng-import `@prisma/client`, dan repo tidak punya script `postinstall`.
- **`.env.production.local` tidak pernah jadi artifact.** File digenerate ulang di job `build` dan `deploy` dari blok `.env-generator`, dengan `umask 077`. Artifact CI bisa diunduh siapa pun yang punya akses job, jadi secret tidak boleh ada di sana.
- **Migrasi database tidak otomatis.** Skema Supabase dikelola manual lewat `supabase/migrations` dan `npm run db:sync-rbac`. Jalankan dari workstation, bukan dari pipeline, supaya tidak ada DDL tak terduga saat deploy.
