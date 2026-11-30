# Deployment — Panel Jurnal Mengajar

Pipeline: GitLab CI (runner tag `server5`) → build di container → rsync artifact → PM2 reload ke LXC target (`LXC_HOST`).

Aplikasi berjalan di **port 3000** pada LXC tersendiri (terpisah dari LXC UmrahQu), sebagai user `www` di bawah PM2 cluster mode.

---

## 1. Variabel GitLab CI/CD

Pipeline ini menyalin **persis** alur `umrahqu-marketplace`: stage `install → lint → typecheck → build → deploy → notify`, builder bun, deploy `alpine:3.22` + `rsync` + `pm2`.

Cukup **5 variabel wajib** (+2 opsional Telegram). Seluruh env aplikasi masuk lewat satu File, bukan 60 variable terpisah.

| Variable | Tipe | Flags | Isi |
|---|---|---|---|
| `ENV_PRODUCTION` | **File** | Protected + Masked | Seluruh isi env produksi. Template: [`docs/env.production.template`](env.production.template) |
| `DEPLOY_SSH_KEY` | **File** | Protected + Masked | Private key ed25519 tanpa passphrase untuk `root@LXC_HOST` |
| `LXC_HOST` | Variable | Protected | IP/hostname LXC tujuan deploy, mis. `192.168.1.210` |
| `DEPLOY_PATH` | Variable | Protected | Path app di server, mis. `/www/wwwroot/Landing-Jurnal-Mengajar` |
| `PM2_APP_NAME` | Variable | Protected | Opsional; default `Panel-Jurnal-Mengajar` |
| `PM2_BIN` | Variable | Protected | Opsional; default `/www/server/nvm/versions/node/v24.21.0/bin/pm2` |
| `NODE_BIN` | Variable | Protected | Opsional; default `/www/server/nvm/versions/node/v24.21.0/bin/node` |
| `DEPLOY_KNOWN_HOSTS` | **File** | Protected | Output `ssh-keyscan -H <LXC_HOST>` |
| `TELEGRAM_BOT_TOKEN` | Variable | Protected + Masked | Opsional, notifikasi pipeline |
| `TELEGRAM_CHAT_ID` | Variable | Protected | Opsional, notifikasi pipeline |

### Yang TIDAK lagi jadi variabel CI

Semua ini hardcode di `.gitlab-ci.yml`, sama seperti umrahqu:

| Nilai | Lokasi |
|---|---|
| `LXC_USER=root` | `variables:` (default) |
| host/path deploy | CI/CD Variables `LXC_HOST`, `DEPLOY_PATH` |
| port `3000` | `ecosystem.config.js` + health check |
| node/pm2 binary | `ecosystem.config.js` (`NODE_BIN`), PM2 ambil dari PATH user `www` |
| image digest `node:24` / `alpine:3.22` | `NODE_IMAGE` / `ALPINE_IMAGE` |

`NEXT_PUBLIC_APP_URL` tidak dipakai CI sama sekali (umrahqu juga tidak); nilainya hidup **di dalam** `ENV_PRODUCTION`.

### Mengisi `ENV_PRODUCTION`

```sh
cp docs/env.production.template /tmp/prod.env
$EDITOR /tmp/prod.env
```

Lalu GitLab: **Add variable** → Key `ENV_PRODUCTION`, Type **File**, tempel isi `/tmp/prod.env`, centang *Protected* + *Masked*.

Isi yang wajib ada (kalau kosong, aplikasi tetap ter-build tapi rusak saat runtime — pipeline tidak memvalidasi isi, sama seperti umrahqu):

| Key | Keterangan |
|---|---|
| `NEXT_PUBLIC_APP_URL` | CSP, redirect auth, link email |
| `NEXT_PUBLIC_SUPABASE_URL` | Juga dibaca `next.config.ts` saat build |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Kosong = middleware lolos tanpa cek auth |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side saja |
| `DATABASE_URL` | |

Sisanya boleh kosong — fitur terkait saja yang nonaktif.

Pipeline melakukan `cp "$ENV_PRODUCTION" .env.production.local` **apa adanya**, tanpa normalisasi atau validasi. Jadi isi variabel GitLab harus sudah final: `NODE_ENV=production`, tanpa komentar `#`, dan tanpa placeholder `your_*`. Template di atas hanya dokumentasi — salin, isi, lalu hapus baris komentar sebelum ditempel ke GitLab.

> **Catatan keamanan.** Seperti umrahqu, `.env.production.local` ikut masuk `artifacts:` job `build`. Artinya siapa pun yang bisa mengunduh artifact bisa membaca `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, dan seluruh key payment. Kalau itu tidak diinginkan, hapus baris `.env.production.local` dari daftar `artifacts:` dan tambahkan blok `cp "$ENV_PRODUCTION" .env.production.local` di awal job `deploy`.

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

`NODE_BIN` di-hardcode di `ecosystem.config.js`. Cocokkan dengan `nvm which 24` di LXC tersebut; kalau versinya beda, ubah konstanta itu (satu tempat saja — PM2 dan health check memakai Node dari PATH user `www`).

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
| install | `install` | ya | `bun install --frozen-lockfile` + verifikasi `node_modules/.prisma/client` |
| lint | `lint` | **tidak** | `eslint . --max-warnings 0` (`allow_failure: true`) |
| typecheck | `typecheck` | **tidak** | `tsc --noEmit` (`allow_failure: true`) |
| build | `build` | ya | `cp "$ENV_PRODUCTION" .env.production.local` → `next build` |
| deploy | `deploy` | ya | rsync → PM2 `--env production` → health gate → `pm2 save` |
| notify | `notify-*` | tidak | Telegram |

Semua job hanya jalan di branch `main`. Menjalankan manual: **CI/CD → Pipelines → Run pipeline**.

### Builder: bun

Sama seperti umrahqu, pakai bun (`bun-v1.4.2` di-install di `before_script`, cache key `bun.lock`). Konsekuensi yang perlu diketahui:

- `bun.lock` **wajib ada dan ter-commit**, kalau tidak `--frozen-lockfile` gagal. Sudah ada di repo.
- `package-lock.json` dibiarkan ada tapi tidak dipakai pipeline.
- bun memblokir lifecycle script dependency secara default. Prisma Client butuh itu, jadi `package.json` memuat `trustedDependencies`:

```json
"trustedDependencies": [
  "@prisma/client", "@prisma/engines", "prisma",
  "@swc/core", "unrs-resolver", "@parcel/watcher"
]
```

Tanpa daftar itu, `@prisma/client` tidak ter-generate dan `lib/prisma-audit.ts` / `services/databases/prisma.ts` gagal saat build.

### Kenapa lint & typecheck non-blocking

Sama seperti umrahqu (`allow_failure: true`), karena kode warisan belum bersih: 1204 warning ESLint (`no-explicit-any`, `react-hooks/*`) dan `tsc` masih menemukan sisa tipe. Keduanya tetap jalan dan hasilnya terlihat di job log, hanya tidak memblokir deploy.

Rencana pengetatan: bersihkan temuan, lalu hapus `allow_failure: true` di kedua job.

### `messages/` ikut dideploy

`i18n/request.ts` memuat `../messages/${locale}.json` secara dinamis. Path itu ditambahkan ke `artifacts:` dan `cp -a` di staging, plus diverifikasi di server (`[7] i18n messages`). umrahqu tidak punya kebutuhan ini; kalau baris ini dihapus, halaman bisa 500 karena file terjemahan tidak ada.

---

## 4. Gerbang kualitas deploy

Deploy gagal kalau salah satu ini tidak terpenuhi:

1. **Artifact lengkap** — `.next`, `node_modules/next/dist/bin/next`, `ecosystem.config.js`, `public/`, `messages/`, `next.config.ts`, `package.json`, `.env.production.local`.
2. **Validasi di server** — 8 pemeriksaan file (node_modules, next, executable, build, public, messages, runtime config) sebelum PM2 disentuh.
3. **Health check** 12×5s ke `http://localhost:3000/` sebagai user `www`.
4. **Guard aset statis** ke `/favicon.png` — homepage bisa balik 200 walau `public/` tidak tersaji.
5. **`pm2 save`** supaya daftar proses bertahan setelah reboot.

Kalau health check gagal, `pm2 status` otomatis dicetak ke job log.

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

- **Worker BullMQ (`worker.ts` / `trigger.config.ts`) tidak ikut pipeline ini.** Kalau `BACKGROUND_JOBS_PROVIDER=bullmq` dipakai produksi, tambahkan app kedua di `ecosystem.config.js` beserta proses PM2 terpisah.
- **Prisma Client** ter-generate lewat `trustedDependencies` di `package.json`, bukan script `postinstall` (repo tidak punya). Job `install` tetap memverifikasi `node_modules/.prisma/client` supaya gagal cepat kalau daftar itu hilang.
- **`.env.production.local` ikut artifact** (sama seperti umrahqu). Kalau tidak diinginkan, lihat catatan keamanan di bagian 1.
- **Migrasi database tidak otomatis.** Skema Supabase dikelola manual lewat `supabase/migrations` dan `bun run db:sync-rbac`. Jalankan dari workstation, bukan dari pipeline, supaya tidak ada DDL tak terduga saat deploy.
- **Node/npm tidak lagi dipakai pipeline**, hanya bun. Script `package.json` tetap kompatibel dengan keduanya.
