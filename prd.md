# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# MYDEVSPACE v1.2

**Nama Produk:** MyDevSpace  
**Jenis Produk:** Personal Learning, Project & Portfolio Management System  
**Versi:** 1.2  
**Status:** Final – Technology Stack Updated  
**Target Pengguna:** Satu pemilik akun  
**Target Deployment:** Cloudflare Free  
**Anggaran Hosting:** Rp0

---

# 1. PENDAHULUAN

## 1.1 Latar Belakang

Pengelolaan aktivitas belajar, keterampilan, pengalaman, dan hasil proyek sering kali tersebar di berbagai tempat sehingga sulit untuk didokumentasikan dan dipantau secara terstruktur.

Kondisi tersebut menyulitkan proses evaluasi perkembangan kemampuan serta penyusunan portofolio profesional karena informasi dan bukti hasil pekerjaan belum terorganisasi dalam satu sistem.

MyDevSpace dikembangkan sebagai aplikasi pribadi untuk mengelola aktivitas pembelajaran, keterampilan, pengalaman, proyek, dan portofolio secara terintegrasi. Aplikasi ini memungkinkan pemilik mendokumentasikan proses belajar, mengelola hasil pekerjaan, serta menyusun portofolio profesional berdasarkan data yang telah tersimpan.

## 1.2 Tujuan Produk

1. Memusatkan pengelolaan profil, pendidikan, keterampilan, dan pengalaman.
2. Mendokumentasikan aktivitas pembelajaran dan sumber belajar.
3. Mengelola proyek, tugas, teknologi, dan dokumentasi hasil pekerjaan.
4. Menghubungkan aktivitas belajar dan proyek dengan keterampilan.
5. Menyediakan fasilitas penyusunan portofolio berdasarkan data yang telah tersimpan.
6. Mempublikasikan portofolio melalui URL yang dapat dibagikan kepada orang lain.

## 1.3 Permasalahan yang Diselesaikan

- Informasi pembelajaran tersebar dan sulit ditelusuri.
- Perkembangan keterampilan tidak terdokumentasi dengan baik.
- Hasil proyek dan proses pengerjaan belum tersimpan secara terstruktur.
- Bukti kemampuan sulit dikumpulkan ketika dibutuhkan.
- Penyusunan portofolio membutuhkan penginputan informasi secara berulang.

---

# 2. RUANG LINGKUP PRODUK

## 2.1 Konsep Produk

MyDevSpace merupakan aplikasi web pribadi yang mengintegrasikan empat area utama:

1. **Personal Profile:** Pengelolaan informasi diri, pendidikan, keterampilan, dan pengalaman.
2. **Learning Management:** Pencatatan aktivitas belajar, sumber pembelajaran, dan catatan.
3. **Project Management:** Pengelolaan proyek, tugas, teknologi, dan dokumentasi.
4. **Portfolio Management:** Penyusunan dan publikasi portofolio profesional.

## 2.2 Target Pengguna

Aplikasi hanya digunakan oleh satu pemilik akun.

Ketentuan:
- Hanya tersedia satu akun administrator/pemilik.
- Tidak tersedia registrasi publik.
- Pengunjung tidak perlu login untuk melihat portofolio publik.
- Pengunjung tidak dapat mengubah data.
- Seluruh pengelolaan data dilakukan melalui halaman administrasi.

## 2.3 Hak Akses

| Pengguna | Hak Akses |
|---|---|
| Owner | Mengelola seluruh data dan pengaturan aplikasi |
| Public Visitor | Melihat informasi portofolio yang dipublikasikan |

---

# 3. KEPUTUSAN TEKNOLOGI

## 3.1 Technology Stack

| Komponen | Teknologi |
|---|---|
| Bahasa Pemrograman | TypeScript |
| Frontend | React |
| Frontend Build Tool | Vite |
| Backend | Hono |
| Runtime | Cloudflare Workers |
| Database | Cloudflare D1 |
| Database Engine | SQLite |
| Database Access | D1 API / Prepared Statements |
| Styling | Bootstrap 5 |
| Version Control | Git |
| Repository | GitHub |
| Package Manager | npm |
| Deployment | Cloudflare Workers |
| File Storage | Cloudflare R2, jika kuota gratis tersedia |

Tidak menggunakan PHP, Laravel, Node.js server tradisional, atau framework backend lain.

## 3.2 Arsitektur Aplikasi

Aplikasi menggunakan arsitektur frontend dan backend yang terintegrasi melalui satu deployment Cloudflare Workers.

Frontend React menangani antarmuka pengguna. Backend Hono menangani API, autentikasi, validasi, dan logika bisnis. Cloudflare D1 digunakan untuk menyimpan data aplikasi.

Alur aplikasi:

1. Pengguna membuka aplikasi melalui browser.
2. React menampilkan halaman sesuai status autentikasi.
3. React mengirim permintaan ke backend melalui HTTP API.
4. Hono menerima permintaan dan menjalankan middleware.
5. Backend memproses validasi dan logika bisnis.
6. Backend mengakses database D1.
7. Hasil pemrosesan dikirim kembali ke frontend.
8. React menampilkan hasil kepada pengguna.

## 3.3 Ketentuan Arsitektur

- Frontend dan backend dipisahkan berdasarkan tanggung jawab.
- Backend menggunakan pola Controller, Service, dan Repository.
- Tidak menempatkan SQL langsung pada komponen React.
- Validasi penting dilakukan di backend.
- API menggunakan format JSON.
- Konfigurasi sensitif menggunakan environment variables atau Cloudflare Secrets.
- Seluruh interaksi database menggunakan parameter binding/prepared statements.
- Gunakan TypeScript strict mode.
- Hindari penggunaan tipe `any` tanpa alasan yang jelas.

---

# 4. FITUR DAN MODUL SISTEM

## 4.1 Dashboard

Dashboard menampilkan ringkasan informasi aplikasi.

Fitur:
- Ringkasan profil.
- Jumlah keterampilan.
- Jumlah aktivitas belajar berdasarkan status.
- Jumlah proyek berdasarkan status.
- Jumlah proyek yang selesai.
- Aktivitas terbaru.
- Status publikasi portofolio.
- Akses cepat menuju modul utama.

## 4.2 Personal Profile

Mengelola informasi pribadi dan profesional.

Data profil:
- Nama lengkap.
- Foto profil.
- Lokasi.
- Headline profesional.
- Biografi.
- URL GitHub.
- URL LinkedIn.
- Website pribadi.

Fitur:
- Menambah dan mengubah informasi profil.
- Mengunggah atau mengganti foto profil.
- Mengelola tautan profesional.

## 4.3 Education Management

Mengelola riwayat pendidikan.

Data:
- Nama institusi.
- Jenjang pendidikan.
- Jurusan.
- Tahun mulai.
- Tahun selesai.
- Status pendidikan.
- Deskripsi.

Fitur:
- Tambah pendidikan.
- Ubah pendidikan.
- Hapus pendidikan.
- Menampilkan beberapa riwayat pendidikan.

## 4.4 Skills Management

Mengelola keterampilan yang dimiliki.

Data:
- Nama keterampilan.
- Kategori.
- Deskripsi.
- Tingkat kemampuan.
- Tanggal mulai mempelajari, jika diketahui.
- Catatan.

Tingkat kemampuan:
- Beginner.
- Basic.
- Intermediate.
- Advanced.
- Expert.

Fitur:
- Tambah keterampilan.
- Ubah keterampilan.
- Hapus keterampilan.
- Menghubungkan keterampilan dengan aktivitas belajar.
- Menghubungkan keterampilan dengan proyek.

## 4.5 Experience Management

Mengelola pengalaman akademik dan profesional.

Data:
- Nama organisasi atau perusahaan.
- Posisi.
- Jenis pengalaman.
- Tanggal mulai.
- Tanggal selesai.
- Deskripsi.
- Pencapaian.

Jenis pengalaman:
- Academic.
- Personal.
- Internship.
- Freelance.
- Organization.
- Professional Work.

Fitur:
- Tambah pengalaman.
- Ubah pengalaman.
- Hapus pengalaman.
- Menampilkan riwayat pengalaman.

## 4.6 Learning Tracker

Digunakan untuk mendokumentasikan aktivitas pembelajaran.

Data aktivitas:
- Judul aktivitas.
- Deskripsi.
- Kategori.
- Nama sumber pembelajaran.
- URL sumber pembelajaran.
- Tanggal mulai.
- Target penyelesaian.
- Tanggal selesai.
- Status.

Kategori pembelajaran:
- Programming.
- Web Development.
- Database.
- Software Engineering.
- UI/UX.
- Networking.
- Cybersecurity.
- Artificial Intelligence.
- Other.

Status pembelajaran:
- Planned.
- In Progress.
- Completed.
- On Hold.
- Cancelled.

Fitur:
- Menambahkan aktivitas belajar.
- Mengubah aktivitas belajar.
- Menghapus aktivitas belajar.
- Menyimpan sumber pembelajaran.
- Mengubah status aktivitas.
- Menghubungkan aktivitas dengan satu atau beberapa keterampilan.
- Melihat riwayat pembelajaran.
- Menampilkan ringkasan aktivitas berdasarkan status.

Ketentuan:
- Sistem menggunakan pencatatan berbasis aktivitas.
- Tidak menggunakan timer.
- Tidak mencatat durasi belajar.
- Satu aktivitas dapat dihubungkan dengan beberapa keterampilan.

## 4.7 Learning Notes

Digunakan untuk menyimpan catatan hasil pembelajaran.

Data:
- Judul catatan.
- Isi catatan.
- Aktivitas pembelajaran terkait.
- Tanggal dibuat.
- Tanggal diperbarui.

Fitur:
- Membuat catatan.
- Mengubah catatan.
- Menghapus catatan.
- Melihat catatan berdasarkan aktivitas belajar.

Seluruh catatan bersifat privat dan tidak ditampilkan pada portofolio publik.

## 4.8 Learning Evidence

Digunakan untuk menyimpan bukti hasil pembelajaran.

Bentuk bukti:
- URL dokumentasi.
- URL repository.
- URL sertifikat.
- File pendukung.

Fitur:
- Menambahkan bukti.
- Menghubungkan bukti dengan aktivitas belajar.
- Menghapus bukti.
- Melihat daftar bukti.

Data bukti pembelajaran tidak boleh otomatis ditampilkan pada portofolio publik.

## 4.9 Project Management

Digunakan untuk mengelola proyek yang dikerjakan.

Data proyek:
- Nama proyek.
- Deskripsi.
- Tujuan.
- Kategori proyek.
- Jenis proyek.
- Tingkat kesulitan.
- Status.
- Tanggal mulai.
- Target penyelesaian.
- Tanggal selesai.

Jenis proyek:
- Academic.
- Personal.
- Freelance.
- Internship.
- Experimental.

Status proyek:
- Planned.
- In Progress.
- Paused.
- Completed.
- Archived.

Fitur:
- Tambah proyek.
- Ubah proyek.
- Hapus proyek.
- Mengubah status proyek.
- Menghubungkan proyek dengan keterampilan.
- Menambahkan teknologi yang digunakan.
- Menambahkan repository.
- Menambahkan demo.
- Menambahkan dokumentasi dan gambar.

## 4.10 Project Tasks

Digunakan untuk mencatat pekerjaan dalam setiap proyek.

Data:
- Judul tugas.
- Deskripsi.
- Prioritas.
- Status.
- Deadline.
- Tanggal selesai.

Status tugas:
- Todo.
- In Progress.
- Done.

Prioritas:
- Low.
- Medium.
- High.

Fitur:
- Menambahkan tugas.
- Mengubah tugas.
- Menghapus tugas.
- Mengubah status tugas.
- Mengatur prioritas.
- Menghubungkan tugas dengan proyek.

## 4.11 Project Documentation

Digunakan untuk mendokumentasikan proses dan hasil proyek.

Data:
- Problem Statement.
- Solution.
- Challenges.
- Results.
- Lessons Learned.

Fitur:
- Menambahkan dokumentasi.
- Mengubah dokumentasi.
- Melihat dokumentasi proyek.

Satu proyek memiliki maksimal satu dokumentasi utama.

## 4.12 Project Resources

Digunakan untuk menyimpan referensi dan sumber daya proyek.

Jenis resource:
- GitHub Repository.
- Live Demo.
- Screenshot.
- Documentation.
- File.

Fitur:
- Menambahkan resource.
- Mengubah resource.
- Menghapus resource.
- Menghubungkan resource dengan proyek.

## 4.13 Portfolio Builder

Digunakan untuk menyusun portofolio profesional dari data yang sudah tersimpan.

Konfigurasi portofolio:
- Judul portofolio.
- Headline.
- About.
- Slug URL.
- Status publikasi.

Konten yang dapat dipilih:
- Profil.
- Pendidikan.
- Keterampilan.
- Pengalaman.
- Proyek.

Fitur:
- Memilih konten yang ingin ditampilkan.
- Mengatur urutan konten.
- Mengatur urutan proyek.
- Menambahkan deskripsi khusus proyek.
- Melihat preview portofolio.
- Mempublikasikan portofolio.
- Menonaktifkan publikasi.

Ketentuan:
- Hanya satu portofolio utama.
- Hanya proyek Completed yang dapat dipublikasikan.
- Data yang tidak dipilih tidak ditampilkan.
- Data pembelajaran dan catatan tidak boleh bocor ke publik.

## 4.14 Public Portfolio

Halaman portofolio dapat diakses oleh pengunjung tanpa login.

URL utama:

`/p/{slug}`

URL detail proyek:

`/p/{slug}/projects/{id}`

Konten:
- Profil profesional.
- Tentang pemilik.
- Pendidikan.
- Keterampilan.
- Pengalaman.
- Proyek terpilih.
- Teknologi yang digunakan.
- Dokumentasi proyek yang dipilih.
- Repository dan demo.

Ketentuan:
- Hanya portofolio berstatus public yang dapat diakses.
- Portofolio private tidak dapat diakses pengunjung.
- Hanya konten terpilih yang ditampilkan.
- Tidak menampilkan email akun login, password, catatan belajar, atau bukti privat.
- Pengunjung hanya memiliki akses baca.

## 4.15 Authentication

Digunakan untuk mengamankan halaman administrasi.

Fitur:
- Login menggunakan email dan password.
- Validasi kredensial.
- Logout.
- Session management.
- Proteksi halaman administrasi.
- Rate limiting login.

Ketentuan:
- Tidak tersedia registrasi publik.
- Password disimpan menggunakan hash yang aman.
- Session cookie menggunakan pengaturan Secure, HttpOnly, dan SameSite sesuai lingkungan.
- Session diperbarui setelah login.
- Seluruh API privat memeriksa autentikasi di backend.

## 4.16 File Management

Digunakan untuk mengelola file yang diperlukan aplikasi.

Jenis file:
- Foto profil.
- Screenshot proyek.
- File dokumentasi.
- Bukti pembelajaran.

Ketentuan:
- Validasi jenis file.
- Validasi ukuran file.
- Nama file dibuat secara acak.
- Validasi MIME type di backend.
- File privat tidak boleh memiliki URL publik yang dapat ditebak.
- Penyimpanan menggunakan Cloudflare R2 jika tersedia dalam kuota gratis.
- Jika penyimpanan file belum dapat diaktifkan tanpa biaya, penggunaan URL eksternal menjadi alternatif sementara.

---

# 5. USER STORIES

| ID | User Story |
|---|---|
| US-01 | Sebagai pemilik, saya ingin mengelola profil pribadi agar informasi profesional tersimpan. |
| US-02 | Saya ingin mengelola pendidikan agar riwayat pendidikan terdokumentasi. |
| US-03 | Saya ingin mencatat keterampilan agar kemampuan dapat dipantau. |
| US-04 | Saya ingin mencatat pengalaman agar perjalanan profesional terdokumentasi. |
| US-05 | Saya ingin mencatat aktivitas belajar agar proses pembelajaran tersimpan. |
| US-06 | Saya ingin menyimpan sumber pembelajaran agar dapat diakses kembali. |
| US-07 | Saya ingin membuat catatan belajar agar materi penting tidak hilang. |
| US-08 | Saya ingin mengubah status belajar agar perkembangan dapat dipantau. |
| US-09 | Saya ingin menghubungkan aktivitas belajar dengan keterampilan. |
| US-10 | Saya ingin mengelola proyek agar hasil pekerjaan terdokumentasi. |
| US-11 | Saya ingin mencatat teknologi yang digunakan dalam proyek. |
| US-12 | Saya ingin mengelola tugas agar pekerjaan proyek terstruktur. |
| US-13 | Saya ingin menyimpan repository dan demo proyek. |
| US-14 | Saya ingin mendokumentasikan tantangan dan solusi proyek. |
| US-15 | Saya ingin memilih proyek untuk ditampilkan di portofolio. |
| US-16 | Saya ingin menggunakan kembali data profil tanpa menginput ulang. |
| US-17 | Saya ingin melihat preview portofolio sebelum dipublikasikan. |
| US-18 | Saya ingin memiliki URL publik untuk membagikan portofolio. |

---

# 6. BUSINESS RULES

1. Sistem hanya memiliki satu pemilik akun.
2. Sistem hanya memiliki satu profil utama.
3. Sistem hanya memiliki satu portofolio utama.
4. Pemilik dapat memiliki banyak riwayat pendidikan.
5. Pemilik dapat memiliki banyak keterampilan.
6. Pemilik dapat memiliki banyak pengalaman.
7. Pemilik dapat memiliki banyak aktivitas pembelajaran.
8. Pemilik dapat memiliki banyak proyek.
9. Satu aktivitas belajar dapat terhubung dengan banyak keterampilan.
10. Satu proyek dapat terhubung dengan banyak keterampilan.
11. Satu proyek dapat memiliki banyak tugas dan resource.
12. Satu proyek memiliki maksimal satu dokumentasi utama.
13. Hanya proyek Completed yang dapat dipilih untuk portofolio publik.
14. Hanya data yang dipilih pemilik yang ditampilkan.
15. Learning Tracker dan Learning Notes selalu privat.
16. Portofolio hanya dapat diakses publik jika visibility bernilai public dan published_at telah terisi.
17. Penghapusan data harus mempertimbangkan hubungan dengan tabel lain.
18. Data yang masih digunakan oleh portofolio harus ditangani dengan aman ketika dihapus.

---

# 7. DATABASE REQUIREMENTS

## 7.1 Database

Database menggunakan Cloudflare D1 dengan SQLite.

Ketentuan:
- Menggunakan relational database.
- Menggunakan foreign key.
- Menggunakan index pada kolom pencarian dan relasi.
- Menggunakan unique constraint untuk mencegah duplikasi.
- Menggunakan migration untuk perubahan struktur database.
- Menggunakan prepared statements.
- Menggunakan transaksi untuk operasi multi-tabel yang harus konsisten.

## 7.2 Daftar Tabel

| No. | Nama Tabel | Fungsi |
|---|---|---|
| 1 | users | Akun pemilik |
| 2 | user_profiles | Profil pribadi |
| 3 | educations | Riwayat pendidikan |
| 4 | skills | Katalog keterampilan |
| 5 | user_skills | Keterampilan pemilik |
| 6 | experiences | Pengalaman |
| 7 | learning_activities | Aktivitas pembelajaran |
| 8 | learning_notes | Catatan belajar |
| 9 | learning_activity_skills | Relasi belajar dan skill |
| 10 | learning_evidences | Bukti pembelajaran |
| 11 | projects | Data proyek |
| 12 | project_skills | Relasi proyek dan skill |
| 13 | project_tasks | Tugas proyek |
| 14 | project_documentations | Dokumentasi proyek |
| 15 | project_resources | Resource proyek |
| 16 | portfolios | Konfigurasi portofolio |
| 17 | portfolio_projects | Proyek yang ditampilkan |
| 18 | portfolio_skills | Skill yang ditampilkan |
| 19 | portfolio_experiences | Pengalaman yang ditampilkan |
| 20 | portfolio_educations | Pendidikan yang ditampilkan |

## 7.3 Ketentuan Struktur Data

- Primary key menggunakan INTEGER.
- Relasi menggunakan foreign key.
- Kolom tanggal menggunakan format ISO 8601 atau format tanggal SQLite yang konsisten.
- Timestamp disimpan dalam format yang konsisten, disarankan UTC.
- Data boolean menggunakan INTEGER 0 atau 1.
- Slug portofolio harus unik.
- Relasi many-to-many memiliki unique constraint.
- Foreign key deletion menggunakan aturan yang sesuai dengan kebutuhan data.

## 7.4 Relasi Utama

- users memiliki satu user_profiles.
- users memiliki banyak educations.
- users memiliki banyak user_skills.
- users memiliki banyak experiences.
- users memiliki banyak learning_activities.
- learning_activities memiliki banyak learning_notes.
- learning_activities terhubung dengan banyak skills.
- users memiliki banyak projects.
- projects terhubung dengan banyak skills.
- projects memiliki banyak project_tasks.
- projects memiliki banyak project_resources.
- projects memiliki maksimal satu project_documentations.
- users memiliki satu portfolios.
- portfolios memiliki banyak portfolio_projects.
- portfolios memiliki banyak portfolio_skills.
- portfolios memiliki banyak portfolio_experiences.
- portfolios memiliki banyak portfolio_educations.

---

# 8. API REQUIREMENTS

Backend menggunakan REST API melalui Hono.

## 8.1 Authentication

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | /api/auth/login | Login |
| POST | /api/auth/logout | Logout |
| GET | /api/auth/me | Informasi sesi pemilik |

## 8.2 Dashboard

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/dashboard | Ringkasan dashboard |

## 8.3 Profile

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/profile | Melihat profil |
| PUT | /api/profile | Mengubah profil |

## 8.4 Education

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/educations | Daftar pendidikan |
| POST | /api/educations | Tambah pendidikan |
| PUT | /api/educations/:id | Ubah pendidikan |
| DELETE | /api/educations/:id | Hapus pendidikan |

## 8.5 Skills

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/skills | Daftar keterampilan |
| POST | /api/skills | Tambah keterampilan |
| PUT | /api/skills/:id | Ubah keterampilan |
| DELETE | /api/skills/:id | Hapus keterampilan |

## 8.6 Experiences

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/experiences | Daftar pengalaman |
| POST | /api/experiences | Tambah pengalaman |
| PUT | /api/experiences/:id | Ubah pengalaman |
| DELETE | /api/experiences/:id | Hapus pengalaman |

## 8.7 Learning

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/learning | Daftar aktivitas belajar |
| POST | /api/learning | Tambah aktivitas |
| GET | /api/learning/:id | Detail aktivitas |
| PUT | /api/learning/:id | Ubah aktivitas |
| DELETE | /api/learning/:id | Hapus aktivitas |

Subresource:
- `/api/learning/:id/notes`
- `/api/learning/:id/evidences`
- `/api/learning/:id/skills`

## 8.8 Projects

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/projects | Daftar proyek |
| POST | /api/projects | Tambah proyek |
| GET | /api/projects/:id | Detail proyek |
| PUT | /api/projects/:id | Ubah proyek |
| DELETE | /api/projects/:id | Hapus proyek |

Subresource:
- `/api/projects/:id/tasks`
- `/api/projects/:id/documentation`
- `/api/projects/:id/resources`
- `/api/projects/:id/skills`

## 8.9 Portfolio

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/portfolio | Pengaturan portofolio |
| PUT | /api/portfolio | Mengubah pengaturan |
| POST | /api/portfolio/publish | Publikasi |
| POST | /api/portfolio/unpublish | Membatalkan publikasi |
| PUT | /api/portfolio/selections | Mengatur konten portofolio |

## 8.10 Public Portfolio

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/public/portfolio/:slug | Melihat portofolio publik |
| GET | /api/public/portfolio/:slug/projects/:id | Detail proyek publik |

API publik harus mengembalikan hanya data yang memang diperbolehkan tampil.

---

# 9. NON-FUNCTIONAL REQUIREMENTS

## 9.1 Security

- Password menggunakan algoritma hash yang aman.
- Password tidak boleh disimpan dalam bentuk teks biasa.
- Gunakan prepared statements.
- Validasi input di backend.
- Terapkan proteksi CSRF jika menggunakan cookie-based authentication.
- Terapkan XSS output escaping.
- Terapkan rate limiting login.
- Gunakan HTTPS.
- Gunakan Secure, HttpOnly, dan SameSite pada cookie sesi.
- Secret tidak boleh dimasukkan ke repository.
- Jangan mengirim data privat melalui API publik.
- Jangan mengandalkan validasi frontend sebagai satu-satunya perlindungan.

## 9.2 Performance

- Target waktu muat halaman maksimal 3 detik dalam kondisi pengujian yang ditentukan.
- Gunakan pagination untuk daftar data.
- Optimalkan query database.
- Hindari pengambilan seluruh data tanpa kebutuhan.
- Optimalkan ukuran gambar.

## 9.3 Usability

- Tampilan responsive.
- Navigasi sederhana.
- Formulir mudah dipahami.
- Status aktivitas dan proyek mudah dibedakan.
- Pesan kesalahan mudah dipahami.
- Mendukung penggunaan melalui desktop dan mobile browser.

## 9.4 Reliability

- Menggunakan penanganan error yang konsisten.
- Database memiliki backup berkala.
- Source code disimpan di GitHub.
- Perubahan database menggunakan migration.
- Operasi multi-tabel harus menjaga konsistensi data.
- Aplikasi dapat dipulihkan apabila deployment bermasalah.

## 9.5 Maintainability

- Menggunakan TypeScript strict mode.
- Struktur frontend dan backend terpisah.
- Menggunakan pola Controller, Service, Repository.
- Menggunakan komponen React yang dapat digunakan kembali.
- Menghindari duplikasi kode.
- Menggunakan ESLint dan formatter.
- Dokumentasi instalasi dan deployment tersedia di README.

---

# 10. STRUKTUR FOLDER PROJECT

```text
mydevspace/
├── src/
│   ├── client/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/
│   │
│   └── server/
│       ├── controllers/
│       ├── services/
│       ├── repositories/
│       ├── routes/
│       ├── middleware/
│       ├── validators/
│       ├── helpers/
│       └── types/
│
├── migrations/
├── public/
├── tests/
├── scripts/
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── wrangler.jsonc
├── .dev.vars.example
├── .gitignore
└── README.md
```

Ketentuan:
- `client` berisi seluruh kode antarmuka.
- `server` berisi API dan logika backend.
- `controllers` menangani request dan response.
- `services` menangani business logic.
- `repositories` menangani akses database.
- `routes` mendefinisikan endpoint.
- `middleware` menangani autentikasi dan keamanan.
- `validators` menangani validasi request.
- `migrations` menyimpan perubahan database.

---

# 11. DEPLOYMENT DAN HOSTING

## 11.1 Pengembangan Lokal

Menggunakan:
- Visual Studio Code.
- Node.js LTS.
- npm.
- TypeScript.
- Vite.
- Hono.
- Wrangler CLI.
- Cloudflare D1 lokal untuk pengujian.

## 11.2 Production Deployment

Menggunakan:
- Cloudflare Workers.
- Cloudflare D1.
- Cloudflare Workers Static Assets untuk frontend.
- GitHub untuk source control.

## 11.3 Anggaran

Target biaya operasional adalah Rp0.

Ketentuan:
- Memprioritaskan layanan gratis.
- Tidak menggunakan VPS berbayar.
- Tidak menggunakan layanan yang membutuhkan biaya bulanan sebagai ketergantungan utama.
- Memantau kuota penggunaan.
- Memeriksa ketentuan paket gratis sebelum deployment.
- Tidak menjanjikan uptime 24/7.
- Tidak menggunakan otomatisasi ping untuk mengakali kebijakan penyedia hosting.

Jika kuota gratis tidak mencukupi, fitur terkait harus dievaluasi sebelum mengaktifkan layanan berbayar.

## 11.4 Backup

- Source code disimpan di GitHub.
- Database D1 memiliki salinan backup yang dapat dipulihkan.
- File penting memiliki salinan lokal.
- Prosedur pemulihan dijelaskan di README.
- Backup diuji secara berkala.

---

# 12. DEVELOPMENT PHASES

## Phase 1 – Project Foundation

- Setup Node.js dan TypeScript.
- Setup React dan Vite.
- Setup Hono.
- Setup Cloudflare Workers.
- Setup database D1.
- Setup migration.
- Setup struktur folder.
- Setup routing dan API.
- Setup error handling.

## Phase 2 – Authentication

- Login.
- Logout.
- Session management.
- Middleware autentikasi.
- Proteksi halaman administrasi.
- Rate limiting.

## Phase 3 – Personal Profile

- Profile.
- Education.
- Skills.
- Experiences.

## Phase 4 – Learning Management

- Learning Tracker.
- Learning Notes.
- Learning Evidence.
- Relasi aktivitas dengan keterampilan.

## Phase 5 – Project Management

- Project CRUD.
- Project Tasks.
- Project Documentation.
- Project Resources.
- Relasi proyek dengan keterampilan.

## Phase 6 – Portfolio

- Portfolio Builder.
- Pemilihan konten.
- Pengaturan urutan.
- Preview.
- Publish dan unpublish.
- Public Portfolio.
- Public Project Detail.

## Phase 7 – Dashboard dan Quality Assurance

- Dashboard summary.
- Recent activity.
- Responsive UI.
- Validasi.
- Security testing.
- Functional testing.
- Perbaikan bug.

## Phase 8 – Deployment

- Persiapan Cloudflare.
- Konfigurasi environment.
- Deployment Workers.
- Setup D1 production.
- Migration production.
- Pengujian URL publik.
- Backup dan dokumentasi.

---

# 13. TESTING REQUIREMENTS

## 13.1 Functional Testing

Seluruh fitur CRUD harus diuji.

## 13.2 Authentication Testing

- Login dengan kredensial benar.
- Login dengan kredensial salah.
- Logout.
- Akses halaman privat tanpa login.
- Akses API privat tanpa autentikasi.
- Pengujian session.

## 13.3 Database Testing

- Pengujian insert.
- Pengujian update.
- Pengujian delete.
- Pengujian foreign key.
- Pengujian unique constraint.
- Pengujian relasi many-to-many.
- Pengujian migration.

## 13.4 Portfolio Testing

- Preview portofolio.
- Publish portofolio.
- Unpublish portofolio.
- Akses portofolio publik.
- Akses portofolio privat.
- Proyek belum selesai tidak dapat dipublikasikan.
- Data privat tidak muncul di halaman publik.

## 13.5 Security Testing

- SQL injection.
- XSS.
- CSRF jika menggunakan cookie-based authentication.
- Akses data tanpa izin.
- Validasi upload.
- Kebocoran secret.
- Rate limiting.

---

# 14. SUCCESS METRICS

1. Aktivitas pembelajaran penting terdokumentasi.
2. Proyek memiliki deskripsi dan dokumentasi.
3. Keterampilan memiliki bukti dari pembelajaran atau proyek.
4. Perkembangan kemampuan dapat ditinjau.
5. Portofolio dapat disusun tanpa memasukkan ulang data.
6. Hasil pekerjaan dapat dibagikan melalui satu URL.
7. Aplikasi dapat diakses secara online selama layanan hosting tersedia.
8. Source code dan data dapat dipulihkan ketika terjadi gangguan hosting.

---

# 15. DEFINITION OF DONE

MVP dinyatakan selesai apabila:

- [ ] Authentication berjalan.
- [ ] Dashboard menampilkan informasi dengan benar.
- [ ] Profile dapat dikelola.
- [ ] Education dapat dikelola.
- [ ] Skills dapat dikelola.
- [ ] Experiences dapat dikelola.
- [ ] Learning Tracker berjalan.
- [ ] Learning Notes berjalan.
- [ ] Learning Evidence dapat dikelola.
- [ ] Project Management berjalan.
- [ ] Project Tasks berjalan.
- [ ] Project Documentation berjalan.
- [ ] Project Resources berjalan.
- [ ] Portfolio Builder berjalan.
- [ ] Public Portfolio dapat diakses.
- [ ] Publish dan unpublish berjalan.
- [ ] Data privat tidak bocor ke halaman publik.
- [ ] Database memiliki migration.
- [ ] Validasi dan proteksi keamanan diterapkan.
- [ ] Tampilan responsive.
- [ ] Source code tersimpan di GitHub.
- [ ] Aplikasi berhasil di-deploy ke Cloudflare.
- [ ] Prosedur backup dan pemulihan tersedia.

---

# 16. KEPUTUSAN PRODUK FINAL

| Komponen | Keputusan |
|---|---|
| Nama | MyDevSpace |
| Konsep | Personal Learning, Project & Portfolio |
| Pengguna | Satu pemilik |
| Bahasa | TypeScript |
| Frontend | React |
| Build Tool | Vite |
| Backend | Hono |
| Runtime | Cloudflare Workers |
| Database | Cloudflare D1 |
| Database Engine | SQLite |
| Styling | Bootstrap 5 |
| Package Manager | npm |
| Version Control | Git |
| Repository | GitHub |
| Hosting | Cloudflare Free |
| File Storage | Cloudflare R2 jika sesuai kuota gratis |
| Anggaran | Rp0 |
| Learning Tracker | Berbasis aktivitas |
| Portfolio | Publik |
| Registrasi Publik | Tidak tersedia |
| Multi-user | Tidak tersedia |

---

**END OF DOCUMENT – MYDEVSPACE PRD v1.2**