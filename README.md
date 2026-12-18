# MyDevSpace v1.2

Sistem manajemen pembelajaran, proyek, dan portofolio pribadi untuk **satu pemilik**. Aplikasi ini membantu satu orang mencatat perkembangan belajar, mengelola proyek, mendokumentasikan hasil kerja, lalu memilih bagian mana yang layak ditampilkan di portofolio publik.

- **Frontend:** React 19, Vite, Bootstrap 5, Bootstrap Icons
- **Backend:** Hono di Cloudflare Workers
- **Database:** Cloudflare D1 (SQLite)
- **Bahasa:** TypeScript strict mode
- **Penyimpanan file opsional:** Cloudflare R2 (fallback ke URL eksternal jika tidak diaktifkan)
- **Biaya target:** Rp0 (paket gratis Cloudflare)

---

## Daftar Isi

1. [Fitur](#fitur)
2. [Struktur Proyek](#struktur-proyek)
3. [Menjalankan di Lokal](#menjalankan-di-lokal)
4. [Script npm](#script-npm)
5. [Konfigurasi Environment](#konfigurasi-environment)
6. [Model Keamanan](#model-keamanan)
7. [Pengujian dan Pemeriksaan](#pengujian-dan-pemeriksaan)
8. [Deployment ke Cloudflare](#deployment-ke-cloudflare)
9. [Penyimpanan File Opsional (R2)](#penyimpanan-file-opsional-r2)
10. [Backup, Pemulihan, dan Migrasi Database](#backup-pemulihan-dan-migrasi-database)
11. [Batasan dan Catatan](#batasan-dan-catatan)

---

## Fitur

- **Autentikasi pemilik tunggal** — login, logout, sesi berbasis cookie, rate limit login, tanpa halaman registrasi publik.
- **Dashboard** — ringkasan jumlah data dan aktivitas terbaru.
- **Profil** — nama, foto (URL), lokasi, headline, bio, tautan GitHub/LinkedIn/website.
- **Pendidikan** — CRUD riwayat pendidikan.
- **Keterampilan** — katalog skill dan level penguasaan milik pemilik.
- **Pengalaman** — CRUD pengalaman akademik, organisasi, magang, freelance, dan profesional.
- **Learning tracker** — aktivitas belajar dengan status, kategori, sumber, tanggal, skill terkait, tanpa timer/durasi.
- **Catatan belajar** — selalu privat; hanya dapat diakses setelah login.
- **Bukti belajar** — tautan atau file (jika R2 aktif); tidak pernah otomatis dipublikasikan.
- **Proyek** — status, kategori, skill, tugas, dokumentasi (maksimal satu per proyek), dan resource.
- **Portfolio builder** — pilih bagian, urutan bagian, skill, pengalaman, pendidikan, dan proyek berstatus `Completed` beserta deskripsi khusus.
- **Portofolio publik** — `/p/:slug` dan `/p/:slug/projects/:id`; hanya tampil setelah dipublikasikan, dan kembali 404 setelah dibatalkan.
- **Manajemen file opsional** — unggah file ke R2; jika binding R2 tidak ada, gunakan URL eksternal (endpoint unggah mengembalikan `503 STORAGE_NOT_CONFIGURED`).
- **API publik yang aman** — tidak pernah mengembalikan email, password hash, catatan belajar, bukti belajar, aktivitas belajar, atau data tugas internal.

---

## Struktur Proyek

```text
mydevspace/
├── src/
│   ├── client/               # Antarmuka React
│   │   ├── components/       # Komponen bersama (Modal, Badge, Pagination, dll.)
│   │   ├── pages/            # Halaman admin dan publik
│   │   ├── layouts/          # AdminLayout (sidebar + topbar)
│   │   ├── hooks/            # useAuth, useApi, useToast
│   │   ├── services/         # api.ts dan definisi endpoint
│   │   ├── types/            # Re-export tipe bersama
│   │   └── utils/            # Utilitas format tanggal/teks
│   ├── server/               # Backend Hono (Cloudflare Worker)
│   │   ├── controllers/      # Menerima request, memanggil service
│   │   ├── services/         # Business logic dan aturan domain
│   │   ├── repositories/     # Akses D1 dengan prepared statement
│   │   ├── routes/           # Definisi endpoint /api/*
│   │   ├── middleware/       # Auth, CSRF/origin guard, error handler
│   │   ├── validators/       # Skema validasi Zod
│   │   ├── helpers/          # Crypto (PBKDF2), error, HTTP, tanggal, pagination
│   │   ├── types/            # Tipe Env dan AppEnv
│   │   └── index.ts          # Entry Worker
│   └── shared/               # Konstanta dan tipe bersama client/server
├── migrations/               # Migrasi D1 (SQL)
├── public/                   # Aset statis (favicon, _headers)
├── tests/                    # Pengujian integrasi API (Vitest + Workers pool)
├── scripts/                  # Skrip utilitas (create-owner)
├── wrangler.jsonc            # Konfigurasi Worker, D1, static assets
├── vite.config.ts            # Vite + plugin React + plugin Cloudflare
├── vitest.config.ts          # Konfigurasi pengujian Workers pool + D1
├── eslint.config.js          # Konfigurasi ESLint flat config
├── .dev.vars.example         # Contoh variabel lokal (salin ke .dev.vars)
└── README.md
```

Rute halaman:

| Rute | Akses | Fungsi |
|---|---|---|
| `/login` | Publik | Login pemilik |
| `/` | Pemilik | Dashboard |
| `/profile`, `/education`, `/skills`, `/experience` | Pemilik | Data profil |
| `/learning`, `/learning/:id` | Pemilik | Learning tracker, catatan, bukti |
| `/projects`, `/projects/:id` | Pemilik | Proyek, tugas, dokumentasi, resource |
| `/portfolio`, `/portfolio/preview` | Pemilik | Portfolio builder dan pratinjau |
| `/p/:slug` | Publik | Portofolio publik (hanya saat `public`) |
| `/p/:slug/projects/:id` | Publik | Detail proyek publik yang dipilih |

---

## Menjalankan di Lokal

Prasyarat:

- Node.js LTS (disarankan 20 atau lebih baru; proyek ini dikembangkan di Node 24)
- npm
- Akun Cloudflare (hanya diperlukan untuk deployment; pengembangan lokal tidak perlu login Cloudflare)

Langkah:

```bash
# 1. Install dependency
npm install

# 2. Terapkan migrasi ke D1 lokal (data tersimpan di .wrangler/state)
npm run db:migrate:local

# 3. Buat akun pemilik di D1 lokal
npm run create-owner -- --local --email owner@example.com --password "GantiDenganPasswordKuat" --name "Nama Pemilik"

# 4. Jalankan server pengembangan
npm run dev
```

Buka `http://localhost:5173`, lalu login di `/login` dengan email dan password yang dibuat pada langkah 3.

Catatan `create-owner`:

- Password minimal 8 karakter dan di-hash dengan PBKDF2-SHA256 (100.000 iterasi), format yang sama dengan backend.
- Skrip menolak jika email sudah terdaftar.
- Opsi tambahan: `--slug <slug>` (default turunan dari nama), `--title "<judul portofolio>"`, `--db <nama-database>`.
- Gunakan `--remote` sebagai pengganti `--local` untuk database produksi.
- Proyek ini sengaja tidak menyediakan endpoint setup/registrasi publik.

Build dan pratinjau hasil produksi secara lokal:

```bash
npm run build
npm run preview   # default http://localhost:4173, memakai Worker + D1 lokal
```

> **Catatan versi plugin:** `@cloudflare/vite-plugin` dipatok pada `1.72.2` agar konfigurasi `wrangler.jsonc` tetap dipakai oleh Vite maupun Wrangler CLI. Plugin versi 2.x membutuhkan format `cloudflare.config.ts` baru; jangan upgrade tanpa memigrasikan konfigurasi terlebih dahulu. `compatibility_date` di `wrangler.jsonc` juga harus didukung runtime workerd yang terpasang.

---

## Script npm

| Script | Perintah | Fungsi |
|---|---|---|
| `npm run dev` | `vite` | Menjalankan aplikasi lengkap (frontend + Worker + D1 lokal) |
| `npm run build` | `tsc -b && vite build` | Typecheck semua project TypeScript lalu build produksi |
| `npm run preview` | `vite preview` | Menjalankan hasil build secara lokal di runtime Workers |
| `npm run deploy` | `npm run build && wrangler deploy` | Build lalu deploy ke Cloudflare Workers |
| `npm run typecheck` | `tsc -b` | Pemeriksaan tipe saja |
| `npm run lint` | `eslint .` | Pemeriksaan lint seluruh kode |
| `npm run format` | `prettier --write .` | Memformat kode dengan Prettier |
| `npm test` | `vitest run` | Menjalankan pengujian integrasi API di runtime Workers |
| `npm run db:migrate:local` | `wrangler d1 migrations apply mydevspace-db --local` | Migrasi D1 lokal |
| `npm run db:migrate:remote` | `wrangler d1 migrations apply mydevspace-db --remote` | Migrasi D1 produksi |
| `npm run create-owner -- ...` | `node scripts/create-owner.mjs ...` | Membuat akun pemilik + profil + portofolio awal |

---

## Konfigurasi Environment

### `wrangler.jsonc`

- `name`: nama Worker (`mydevspace`)
- `main`: `src/server/index.ts`
- `compatibility_date` dan `compatibility_flags`
- `assets.not_found_handling: "single-page-application"` — fallback SPA untuk rute non-API
- `assets.run_worker_first: ["/api/*"]` — semua request `/api/*` ditangani Worker
- `d1_databases`: binding `DB` ke database `mydevspace-db`
- `vars.ENVIRONMENT`: `"production"` untuk deployment

### Variabel dan rahasia

- **Tidak ada secret yang di-commit.** `.dev.vars` dan `.env*` sudah masuk `.gitignore`.
- Salin `.dev.vars.example` menjadi `.dev.vars` bila perlu mengubah variabel lokal. `ENVIRONMENT=development` dipakai untuk penanda lingkungan; flag `Secure` pada cookie ditentukan dari skema request (`https:`).
- `create-owner` dan login tidak membutuhkan secret tambahan; kunci sesi dibuat acak di server dan disimpan di tabel `sessions`.
- Untuk produksi, gunakan HTTPS bawaan Cloudflare agar cookie sesi otomatis bertanda `Secure`.

---

## Model Keamanan

- **Password:** PBKDF2-SHA256, 100.000 iterasi, salt acak 16 byte, perbandingan waktu-konstan. Email yang tidak terdaftar tetap menjalankan hash dummy agar respons tidak membocorkan keberadaan akun.
- **Sesi:** token acak 32 byte (base64url) disimpan di tabel `sessions` dengan masa berlaku 7 hari. Cookie `mds_session` bersifat `HttpOnly`, `SameSite=Lax`, `Secure` pada HTTPS, `Path=/`.
- **Rate limit login:** maksimal 8 percobaan gagal per IP dalam 15 menit (tabel `login_attempts`); percobaan berikutnya mendapat `429 RATE_LIMITED`.
- **Proteksi CSRF:** permintaan non-GET diperiksa header `Sec-Fetch-Site` dan `Origin`; lintas situs ditolak `403 CSRF_REJECTED`.
- **Validasi input:** semua body divalidasi di backend dengan Zod; error validasi dikembalikan sebagai `422 VALIDATION_ERROR` dengan detail per field.
- **Akses database:** seluruh query memakai prepared statement dan binding parameter; operasi multi-tabel yang perlu konsistensi memakai `DB.batch` (transaksi D1).
- **Kepemilikan data:** setiap query data privat difilter berdasarkan `user_id` pemilik sesi.
- **Privasi portofolio publik:**
  - Portofolio berstatus `private` mengembalikan `404` di API publik.
  - Hanya proyek berstatus `Completed` yang dapat dipilih; jika status proyek berubah dari `Completed`, proyek otomatis dikeluarkan dari pilihan portofolio. Saat publikasi, pilihan proyek non-`Completed` juga dibersihkan.
  - Bagian yang dinonaktifkan tidak dirender; detail proyek publik mengembalikan `404` jika bagian `projects` dimatikan.
  - Resource publik hanya yang memiliki URL (bukan file privat).
  - Respons publik tidak pernah memuat email, password, catatan belajar, bukti belajar, aktivitas belajar, atau tugas internal.
- **Header keamanan statis:** `public/_headers` menambahkan `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, dan `Permissions-Policy` untuk aset yang disajikan Cloudflare.

Format respons API:

```json
{ "data": { "...": "..." } }
```

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [] } }
```

---

## Pengujian dan Pemeriksaan

```bash
npm test          # 15 tes integrasi API di runtime Workers dengan D1 terisolasi
npm run lint      # ESLint
npm run typecheck # TypeScript strict untuk client, worker, dan konfigurasi
npm run build     # Build produksi lengkap
```

Cakupan pengujian integrasi (`tests/api.test.ts`):

- Health check, proteksi rute admin, login benar/salah, cookie sesi, logout, rate limit, CSRF/origin guard.
- CRUD profil, pendidikan, skill (termasuk duplikat), dan pengalaman.
- Learning tracker: aktivitas, catatan privat, bukti, filter, dashboard, dan penghapusan.
- Proyek: tugas, dokumentasi tunggal (upsert), resource, cascade delete.
- Portfolio builder: validasi `Completed`-only, urutan bagian, slug unik, publikasi, pembatalan publikasi, pembersihan proyek non-`Completed`, dan pengecekan kebocoran data privat pada respons publik.
- Endpoint file mengembalikan `503 STORAGE_NOT_CONFIGURED` saat binding R2 tidak ada.

Pengujian berjalan di dalam runtime Workers (`@cloudflare/vitest-plugin`) dan menerapkan migrasi D1 secara otomatis sebelum pengujian.

---

## Deployment ke Cloudflare

1. Login ke Cloudflare:

   ```bash
   npx wrangler login
   ```

2. Buat database D1 produksi:

   ```bash
   npx wrangler d1 create mydevspace-db
   ```

3. Salin `database_id` dari output perintah di atas ke `wrangler.jsonc` (ganti placeholder `local-mydevspace-db`). Pastikan `database_name` tetap `mydevspace-db`.

4. Terapkan migrasi ke database produksi:

   ```bash
   npm run db:migrate:remote
   ```

5. Buat akun pemilik di database produksi:

   ```bash
   npm run create-owner -- --remote --email owner@example.com --password "PasswordKuatAnda" --name "Nama Pemilik" --slug nama-anda
   ```

6. Deploy:

   ```bash
   npm run deploy
   ```

   Perintah ini menjalankan build Vite (menghasilkan Worker + aset statis di `dist/`) lalu `wrangler deploy`. Worker akan tersedia di `https://mydevspace.<subdomain-anda>.workers.dev`. Domain kustom dapat ditambahkan melalui dashboard Cloudflare (Workers → Settings → Domains & Routes).

7. Verifikasi:

   ```bash
   curl https://mydevspace.<subdomain-anda>.workers.dev/api/health
   ```

   Lalu buka `/login` dan masuk dengan akun pemilik.

Alternatif tanpa langkah build manual: `npm run deploy` sudah mencakup `npm run build`.

---

## Penyimpanan File Opsional (R2)

Fitur unggah file (bukti belajar dan resource proyek) hanya aktif jika binding R2 bernama `FILES` tersedia. Tanpa R2, aplikasi tetap berfungsi penuh dengan URL eksternal.

Mengaktifkan R2:

```bash
npx wrangler r2 bucket create mydevspace-files
```

Tambahkan ke `wrangler.jsonc`:

```jsonc
"r2_buckets": [
  {
    "binding": "FILES",
    "bucket_name": "mydevspace-files"
  }
]
```

Batasan unggahan:

- Tipe yang diizinkan: `png`, `jpeg`, `webp`, `gif` (maksimal 2 MB) serta `pdf`, `txt`, `md` (maksimal 5 MB).
- Nama file disimpan dengan kunci acak heksadesimal + ekstensi.
- `POST /api/files` (multipart, field `file`) → `{ key, url: "/api/files/<key>", size, contentType }`.
- `GET /api/files/:key` hanya dapat diakses setelah login.
- Jika binding `FILES` tidak ada, kedua endpoint mengembalikan `503 STORAGE_NOT_CONFIGURED`.

Catatan kuota gratis R2 dan D1 dapat berubah; pantau pemakaian di dashboard Cloudflare.

---

## Backup, Pemulihan, dan Migrasi Database

### Backup D1

```bash
mkdir -p backups
npx wrangler d1 export mydevspace-db --remote --output backups/mydevspace-$(date +%Y%m%d-%H%M%S).sql
```

Di PowerShell (Windows):

```powershell
New-Item -ItemType Directory -Force backups | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
npx wrangler d1 export mydevspace-db --remote --output "backups/mydevspace-$stamp.sql"
```

- Simpan file backup di luar repository (folder `backups/` sebaiknya tidak di-commit; tambahkan ke `.gitignore` bila perlu) dan salin ke penyimpanan lokal/cloud pribadi.
- Lakukan backup berkala secara manual atau lewat cron/CI milik Anda. Tidak ada otomatisasi ping yang mengakali kebijakan penyedia.

### Pemulihan dari file SQL

Untuk database baru/kosong:

```bash
npx wrangler d1 create mydevspace-db-restore
# salin database_id baru ke wrangler.jsonc (atau gunakan config terpisah)
npx wrangler d1 execute mydevspace-db-restore --remote --file backups/mydevspace-YYYYMMDD-HHMMSS.sql
```

Uji prosedur pemulihan secara berkala dengan mengimpor file backup ke database D1 lokal:

```bash
npx wrangler d1 execute mydevspace-db --local --file backups/mydevspace-YYYYMMDD-HHMMSS.sql
```

### Time Travel D1

Cloudflare D1 menyimpan riwayat perubahan (sesuai kuota paket). Untuk melihat titik waktu yang tersedia:

```bash
npx wrangler d1 time-travel info mydevspace-db --remote
```

Untuk memulihkan ke timestamp tertentu:

```bash
npx wrangler d1 time-travel restore mydevspace-db --remote --timestamp "2026-12-16T12:00:00Z"
```

Periksa dokumentasi Cloudflare untuk batas retensi Time Travel pada paket gratis.

### Migrasi database

- Semua perubahan skema ditambahkan sebagai file SQL baru di `migrations/` dengan nomor urut berikutnya, misalnya `0002_nama_perubahan.sql`. Jangan mengubah migrasi yang sudah diterapkan di produksi.
- Terapkan ke lokal: `npm run db:migrate:local`.
- Terapkan ke produksi: `npm run db:migrate:remote`.
- D1 tidak mendukung rollback otomatis; siapkan backup sebelum migrasi destruktif.

### Source code

- Simpan source code di repositori GitHub pribadi.
- Jangan pernah meng-commit `.dev.vars`, `.env`, atau secret lain.

---

## Batasan dan Catatan

- **Satu pemilik:** tidak ada registrasi publik, multi-user, atau berbagi akses. Akun pemilik dibuat hanya lewat `scripts/create-owner.mjs`.
- **Tidak ada timer/durasi belajar:** learning tracker sengaja hanya mencatat status, tanggal, sumber, dan catatan.
- **Dokumentasi proyek:** maksimal satu per proyek (diperbarui di tempat).
- **Catatan belajar selalu privat** dan tidak memiliki opsi publikasi.
- **Bukti belajar tidak pernah otomatis publik.** Hanya resource proyek ber-URL yang dapat tampil di halaman proyek publik.
- **Publikasi portofolio tidak otomatis:** pemilik harus menekan Publikasi; membatalkan publikasi langsung menonaktifkan akses publik.
- **File:** tanpa R2, unggah file tidak tersedia; gunakan URL eksternal.
- **Kuota gratis Cloudflare:** batas request Worker, baris D1, dan operasi R2 mengikuti paket gratis yang berlaku. Tidak ada jaminan uptime 24/7.
- **Plugin Vite Cloudflare dipatok di 1.72.2** dan `compatibility_date` di `wrangler.jsonc` harus kompatibel dengan workerd yang terpasang.
- **`vitest`/test pool** menjalankan pengujian di runtime Workers; pengujian tidak membutuhkan akun Cloudflare.
#   s u i c h i r o  
 