# Deployment — Panel Jurnal Mengajar

Pipeline: GitLab CI (runner tag `server5`) → build di container → rsync artifact → PM2 reload di LXC `192.168.1.210`.

Aplikasi berjalan di **port 3000** pada LXC tersendiri (terpisah dari LXC UmrahQu), sebagai user `www` di bawah PM2 cluster mode.

---

## 1. Variabel GitLab CI/CD

**Settings → CI/CD → Variables.** Centang *Protected* untuk semua.

Cukup **3 variabel**. Seluruh env aplikasi masuk lewat satu File, bukan 60 variable terpisah.

| Variable | Tipe | Masked | Isi |
|---|---|---|---|
| `ENV_PRODUCTION` | **File** | ya | Seluruh isi env produksi. Template: [`docs/env.production.template`](env.production.template) |
| `DEPLOY_SSH_KEY` | **File** | ya | Private key ed25519 tanpa passphrase untuk `root@192.168.1.210` |
| `DEPLOY_KNOWN_HOSTS` | **File** | tidak | Output `ssh-keyscan -H 192.168.1.210` |

Opsional, untuk notifikasi pipeline: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.

`DEPLOY_HOST`, `DEPLOY_PATH`, `APP_PORT`, `NODE_BIN`, `PM2_BIN` di-hardcode di `.gitlab-ci.yml` — satu sumber kebenaran, ubah di sana kalau pindah server.

### Mengisi `ENV_PRODUCTION`

```sh
cp docs/env.production.template /tmp/prod.env
$EDITOR /tmp/prod.env          # isi nilai WAJIB, biarkan kosong yang tak dipakai
```

Lalu di GitLab: **Add variable** → Key `ENV_PRODUCTION`, Type **File**, tempel isi `/tmp/prod.env`, centang *Protected* + *Masked*.

Yang **wajib** terisi di template (pipeline gagal kalau kosong):

| Key | Keterangan |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Dipakai CSP, redirect auth, link email |
| `NEXT_PUBLIC_SUPABASE_URL` | Juga dibaca `next.config.ts` saat build |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Kosong = middleware lolos tanpa cek auth |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side saja |
| `DATABASE_URL` | |

Sisanya boleh kosong — baris `KEY=` tidak merusak aplikasi, fitur terkait saja yang nonaktif.

Pipeline memproses file itu secara defensif:

- komentar `#` dan baris kosong dibuang, CRLF (copy-paste dari Windows) dinormalkan
- `NODE_ENV` selalu dipaksa `production`
- validasi 5 key wajib benar-benar berisi
- nilai placeholder template (`your_*`, `re_your_*`, `tr_dev_your_*`) dilaporkan sebagai peringatan di job log, beserta nomor barisnya
- file hasilnya `chmod 600`, tidak pernah masuk artifact CI

### Fallback variable individual

Kalau `ENV_PRODUCTION` kosong, pipeline otomatis memakai variable individual (`NEXT_PUBLIC_SUPABASE_URL`, dst. — 60 nama, lihat blok `.env-generator`). Berguna untuk staging atau kalau kamu lebih suka per-variable. Tidak perlu diisi kalau `ENV_PRODUCTION` sudah ada.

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
