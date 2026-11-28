# Execution Plan untuk Claude Code: Pembangunan Bakat MRSM

Dokumen ini ialah pelan eksekusi fasa demi fasa yang direka khusus untuk dijalankan bersama **Claude Code**. Pembangunan dimulakan dengan **Frontend & Mobile-First (Soft Claymorphism)** menggunakan lapisan data olokan (*mock repository*) terlebih dahulu supaya keseluruhan aliran 12 role boleh diuji dan ditunjukkan kepada klien dengan cepat, sebelum disambungkan ke **Google Sheets + Google Drive API** dan dilancarkan di **Vercel**.

## 1. Ringkasan Projek & Peraturan Teras (Untuk `CLAUDE.md`)

Salin bahagian ini ke dalam fail `CLAUDE.md` di root projek supaya Claude Code sentiasa mematuhi seni bina yang ditetapkan sepanjang pembangunan:

* **Nama Sistem:** Pembangunan Bakat MRSM

* **Repositori GitHub:** <https://github.com/biyamin23/pemb_bakat_2026>

* **Google Sheet (Pangkalan Data):** [Pautan Google Sheet](https://docs.google.com/spreadsheets/d/1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ/edit?usp=drive_link) (`GOOGLE_SHEET_ID=1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ`)

* **Google Drive (Simpan Gambar Laporan):** [Pautan Folder Gambar](https://drive.google.com/drive/folders/1dzrQzn5gIYRysdAhRQqHDUc1oNlg45Om?usp=drive_link) (`GOOGLE_DRIVE_IMAGES_FOLDER_ID=1dzrQzn5gIYRysdAhRQqHDUc1oNlg45Om`)

* **Google Drive (Simpan Fail PDF):** [Pautan Folder PDF](https://drive.google.com/drive/folders/1TVbDyOQCAab931NjOdxn3Co3w_HQM9XO?usp=drive_link) (`GOOGLE_DRIVE_FORMS_FOLDER_ID=1TVbDyOQCAab931NjOdxn3Co3w_HQM9XO`)

* **Stack Utama:** Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons, Vercel Hosting

* **Pangkalan Data & Storan:** Google Sheets (12+ tab) sebagai pangkalan data, Google Drive sebagai storan gambar laporan & borang PDF (melalui Google Service Account di bahagian server; pastikan Google Sheet dan kedua-dua folder Drive dikongsi sebagai *Editor* dengan emel Service Account)

* **Tema UI:** **Soft Claymorphism (Mobile-First)** — fokus skrin telefon 375px–430px dahulu, kontras teks WCAG AA, sasaran sentuhan minimum 44x44px, navigasi bawah (*bottom navigation bar*) pada mobile dan *sidebar* ringkas pada desktop

* **Autentikasi:** Log masuk menggunakan **No Gaji sahaja** untuk semua pengguna (dilindungi dengan HTTP-only session cookie, normalisasi teks, rate limiting pada API login, dan rakaman automatik dalam `Audit_Logs`)

* **12 Role Rasmi (Menyokong Multi-Role):**

   1. `SUPER_ADMIN` — Pengurusan pengguna (CRUD), pengurusan laporan, paparan Audit Logs

   2. `ADMIN` — Pendaftaran elemen koku (`BB`, `KP`, `SP`, `SKP`), penetapan guru penasihat, pendaftaran pelajar (`nama`, `no_maktab`, `rumah_sukan`, opsyenal `tingkatan`/`kelas`) termasuk import pukal CSV/Excel, serta pengurusan Maklumat Umum & Muat Turun

   3. `TPPB` — Menerima & mengesahkan laporan pertemuan (selari dengan Ketua Penyelaras selepas semakan Penyelaras)

   4. `KETUA_PENYELARAS` — Menerima & mengesahkan laporan pertemuan, serta menghantar notifikasi peringatan dalam aplikasi kepada Penyelaras yang belum menyemak

   5. `PENYELARAS_BB` — Terima & semak laporan Badan Beruniform, daftar ahli unit

   6. `PENYELARAS_KP` — Terima & semak laporan Kelab & Persatuan, daftar ahli unit

   7. `PENYELARAS_SP` — Terima & semak laporan Sukan & Permainan, daftar ahli unit

   8. `PENYELARAS_SKP` — Terima & semak laporan Sekretariat Kepimpinan Pelajar, daftar ahli unit

   9. `PENASIHAT_BB` — Isi Rancangan Tahunan, daftar ahli, isi laporan pertemuan Badan Beruniform

  10. `PENASIHAT_KP` — Isi Rancangan Tahunan, daftar ahli, isi laporan pertemuan Kelab & Persatuan

  11. `PENASIHAT_SP` — Isi Rancangan Tahunan, daftar ahli, isi laporan pertemuan Sukan & Permainan

  12. `PENASIHAT_SKP` — Isi Rancangan Tahunan, daftar ahli, isi laporan pertemuan SKP

* **Aliran Status Laporan:** `DRAF` → `DIHANTAR` (Penasihat) → `DISEMAK` (Penyelaras kategori berkenaan) → `DISAHKAN` (sama ada **Ketua Penyelaras ATAU TPPB**). Boleh dipulangkan ke status `PERLU_PEMBETULAN` beserta ulasan.

* **Syarat Wajib Rancangan Tahunan:** Guru Penasihat wajib menghantar/mendapat pengesahan **Rancangan Tahunan Koku** bagi unitnya sebelum borang **Laporan Pertemuan pertama** boleh dihantar.

* **Corak Seni Bina (Wajib):** Gunakan **Repository Pattern** (`src/lib/repositories/`). Fasa 0–5 menggunakan `mockRepository.ts` supaya UI boleh disiapkan dan diuji sepenuhnya tanpa Google API; Fasa 6 menggantikannya dengan `sheetsRepository.ts` tanpa mengubah komponen UI.

## 2. Sistem Reka Bentuk Soft Claymorphism (Mobile-First)

| Elemen | Spesifikasi Gaya | 
| ----- | ----- | 
| **Latar Belakang Utama** | `#EEF2F9` (biru kelabu sangat lembut supaya kad timbul jelas) | 
| **Permukaan Kad (`clay-card`)** | `#F7F9FD`, `rounded-3xl`, bayang luar lembut `8px 8px 18px rgba(163, 177, 198, 0.35), -6px -6px 14px rgba(255, 255, 255, 0.9)`, bayang dalam halus `inset 2px 2px 4px rgba(255,255,255,0.8)` | 
| **Butang Utama (`clay-btn-primary`)** | Biru MARA/Korporat lembut `#3B6EF5` dengan gradasi halus, bucu `rounded-2xl`, kesan tekan (`active:scale-[0.98]`), teks putih kontras tinggi | 
| **Medan Input (`clay-input`)** | Latar `#E6ECF5`, `rounded-2xl`, bayang dalam (*inset shadow*) supaya kelihatan terbenam kemas dan mudah dibaca di skrin kecil | 
| **Warna Status (Badge)** | `DRAF` (kelabu), `DIHANTAR` (biru), `DISEMAK` (amber/kuning), `DISAHKAN` (hijau zamrud), `PERLU_PEMBETULAN` (merah karang) | 
| **Susun Atur Mobile** | Kontena utama dengan `pb-24` (ruang *bottom navigation bar*), tajuk ringkas, *sticky header* dengan **Role/Unit Switcher** untuk pengguna multi-role | 

## 3. Struktur Folder Projek Disyorkan

```
src/
├── app/
│ ├── layout.tsx # Font, metadata, AuthProvider, ToastProvider
│ ├── page.tsx # Halaman Log Masuk (No Gaji)
│ ├── dashboard/
│ │ ├── layout.tsx # Mobile-first shell (Header + BottomNav / Sidebar)
│ │ ├── page.tsx # Dashboard dinamik mengikut role aktif
│ │ ├── laporan/ # Senarai, borang isi laporan, butiran & cetak PDF
│ │ ├── rancangan-tahunan/ # Borang & pengesahan Rancangan Tahunan Koku
│ │ ├── ahli/ # Pendaftaran ahli unit (tarik dari data Pelajar)
│ │ ├── semakan/ # Paparan semakan Penyelaras & pengesahan TPPB/KP
│ │ ├── maklumat-umum/ # Pemakluman, Takwim Koku, Senarai Ahli Rumah Sukan
│ │ ├── muat-turun/ # Pusat muat turun borang PDF
│ │ ├── admin/ # Pengurusan Unit Koku, Guru Penasihat, Pelajar & CSV Import
│ │ └── super-admin/ # CRUD Pengguna & Audit Logs
│ └── api/ # API Routes (Fasa 6: Auth, Sheets CRUD, Drive Upload)
├── components/
│ ├── ui/ # ClayCard, ClayButton, ClayInput, ClaySelect, ClayBadge, ClayModal, BottomNav
│ ├── layout/ # RoleSwitcher, MobileHeader, NotificationBell
│ ├── laporan/ # AttendanceChecklist, PhotoUploader, ReportPdfDocument
│ └── admin/ # CsvImportModal, StudentTable, UserForm
├── lib/
│ ├── types.ts # Semua interface TypeScript (12+ tab + enum role/status)
│ ├── permissions.ts # Matriks kebenaran 12 role & helper akses
│ ├── mock-data.ts # Data contoh MRSM (BB, KP, SP, SKP, Pelajar, Laporan)
│ ├── repositories/
│ │ ├── index.ts # Penukar antara mockRepository & sheetsRepository via env
│ │ ├── mockRepository.ts # Implementasi olokan (Fasa 0–5)
│ │ └── sheetsRepository.ts # Implementasi Google Sheets & Drive (Fasa 6)
│ ├── google/
│ │ ├── sheets.ts # Wrapper Google Sheets API + cache & retry
│ │ └── drive.ts # Wrapper Google Drive API (upload gambar & PDF)
│ └── utils/
│ ├── imageCompression.ts # Kompres gambar klien ke bawah 400KB
│ └── csvParser.ts # Parser CSV/Excel untuk import pukal pelajar & guru

```

## 4. Skema Pangkalan Data Google Sheets (12+ Tab)

**Google Sheet Sasaran:** `1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ`

| Tab | Kolum Wajib (Header Baris 1) | 
| ----- | ----- | 
| `Users` | `user_id`, `no_gaji`, `nama`, `email`, `jawatan`, `aktif` | 
| `User_Roles` | `assignment_id`, `user_id`, `role`, `kategori_koku`, `unit_id` | 
| `Unit_Koku` | `unit_id`, `nama_unit`, `kategori`, `status` | 
| `Pelajar` | `no_maktab`, `nama`, `rumah_sukan`, `tingkatan`, `kelas`, `aktif` | 
| `Ahli_Unit` | `ahli_id`, `unit_id`, `no_maktab`, `jawatan_pelajar`, `tarikh_daftar`, `didaftar_oleh` | 
| `Rancangan_Tahunan` | `rt_id`, `unit_id`, `tahun`, `isi_rancangan`, `status`, `disahkan_oleh`, `tarikh_sah` | 
| `Laporan_Pertemuan` | `laporan_id`, `unit_id`, `kategori`, `tarikh`, `bil_pertemuan`, `masa_mula`, `masa_tamat`, `objektif`, `aktiviti`, `gambar_urls`, `disediakan_oleh`, `jawatan_penyedia`, `status`, `disemak_oleh`, `disahkan_oleh`, `jawatan_pengesah`, `ulasan`, `tarikh_cipta` | 
| `Kehadiran` | `kehadiran_id`, `laporan_id`, `jumlah_ahli`, `jumlah_hadir`, `senarai_tidak_hadir_no_maktab` | 
| `Pengumuman` | `id`, `tajuk`, `kandungan`, `tarikh`, `dibuat_oleh`, `aktif` | 
| `Takwim_Koku` | `id`, `tarikh`, `perkara`, `kategori`, `catatan` | 
| `Muat_Turun` | `id`, `nama_borang`, `kategori`, `drive_file_id`, `drive_url`, `tarikh_muat_naik` | 
| `Notifikasi` | `notif_id`, `kepada_user_id`, `dari_user_id`, `mesej`, `dibaca`, `tarikh` | 
| `Audit_Logs` | `log_id`, `user_id`, `no_gaji`, `aksi`, `modul`, `butiran`, `masa` | 

*Nota: `Notifikasi` dan `Audit_Logs` diasingkan kepada tab sendiri (jumlah 13 tab keseluruhan) supaya mudah diurus dan tidak bercampur.*

## 5. Pelan Eksekusi Fasa demi Fasa (Bermula Frontend & Mobile-First)

Jalankan **satu fasa dalam satu sesi Claude Code**, uji paparan pada mod telefon (*DevTools 390x844*), dan lakukan `git commit` serta `git push` ke `https://github.com/biyamin23/pemb_bakat_2026` selepas setiap fasa lulus kriteria penerimaan.

### Fasa 0: Inisialisasi Projek, GitHub, Design System Soft Claymorphism & Kontrak Data

**Matlamat:** Menyediakan tapak Next.js yang disambungkan ke repositori GitHub rasmi, komponen UI asas Soft Claymorphism yang mobile-first, kontrak TypeScript untuk semua tab, dan data olokan MRSM.

**Tugasan:**

* Klon atau sambungkan projek ke repositori GitHub `https://github.com/biyamin23/pemb_bakat_2026`.

* Inisialisasi projek Next.js (App Router, TypeScript, Tailwind CSS) dan pasang `lucide-react`.

* Cipta `CLAUDE.md` berdasarkan Seksyen 1 dokumen ini (termasuk ID Google Sheet dan folder Google Drive).

* Bina utiliti CSS Soft Claymorphism dalam `globals.css` dan komponen boleh guna semula dalam `src/components/ui/`: `ClayCard`, `ClayButton`, `ClayInput`, `ClaySelect`, `ClayBadge`, `ClayModal`, `EmptyState`.

* Cipta `src/lib/types.ts`, `src/lib/permissions.ts`, `src/lib/mock-data.ts` (mengandungi pengguna contoh bagi semua 12 role termasuk 1 guru multi-role, contoh pelajar dengan `no_maktab`, `nama`, `rumah_sukan`, dan contoh unit BB/KP/SP/SKP).

* Bina `src/lib/repositories/mockRepository.ts` dengan fungsi CRUD lengkap menggunakan `localStorage` / memori supaya perubahan semasa ujian frontend kekal sementara.

**Prompt untuk Claude Code:**

```
Rujuk EXECUTION_PLAN_MRSM.md dan laksanakan Fasa 0 sahaja.
1. Sambungkan projek ke repositori GitHub https://github.com/biyamin23/pemb_bakat_2026 dan sediakan projek Next.js (App Router, TypeScript, Tailwind CSS) dengan lucide-react.
2. Cipta CLAUDE.md berdasarkan Seksyen 1 (termasuk rujukan GitHub, GOOGLE_SHEET_ID, dan folder Google Drive gambar & PDF).
3. Cipta sistem reka bentuk Soft Claymorphism (mobile-first, WCAG AA contrast, sasaran sentuhan minimum 44px) dalam globals.css dan komponen asas dalam src/components/ui/ (ClayCard, ClayButton, ClayInput, ClaySelect, ClayBadge, ClayModal).
4. Cipta src/lib/types.ts, src/lib/permissions.ts untuk semua 12 role + sokongan multi-role, serta src/lib/mock-data.ts dan src/lib/repositories/mockRepository.ts dengan data contoh MRSM (termasuk pelajar dengan no_maktab, nama, rumah_sukan).
5. Pastikan npm run build lulus tanpa ralat TypeScript, kemudian sediakan commit pertama.

```

**Kriteria Penerimaan:**

* `npm run build` dan `npm run dev` berjalan bersih tanpa ralat.

* Remote Git `origin` menghala ke `https://github.com/biyamin23/pemb_bakat_2026`.

* Semua 12 role dan struktur `Pelajar` (`no_maktab`, `nama`, `rumah_sukan`) ditakrifkan tepat dalam `types.ts`.

### Fasa 1: Skrin Log Masuk (No Gaji), Sesi & Shell Navigasi Mobile-First

**Matlamat:** Membina pengalaman log masuk No Gaji yang ringkas serta kerangka navigasi telefon (Header + Role/Unit Switcher + Bottom Navigation Bar).

**Tugasan:**

* Bina halaman `/` (Log Masuk) dengan gaya Soft Claymorphism: input **No Gaji** sahaja, butang masuk mesra ibu jari, dan senarai akses pantas No Gaji demo (hanya muncul dalam mod pembangunan/mock untuk memudahkan ujian).

* Bina `AuthContext` yang menyimpan pengguna aktif, senarai tugasan (`User_Roles`), dan **role/unit aktif semasa**.

* Bina `src/app/dashboard/layout.tsx`:

  * *Mobile:* Sticky Header (nama sistem, ikon loceng notifikasi, **Role/Unit Switcher** jika pengguna ada lebih daripada 1 peranan) + **Bottom Navigation Bar** dinamik mengikut role aktif.

  * *Desktop/Tablet:* Sidebar kiri responsif dengan kad profil pengguna dan pautan modul yang sama.

**Prompt untuk Claude Code:**

```
Laksanakan Fasa 1 daripada EXECUTION_PLAN_MRSM.md.
1. Bina halaman log masuk (/) gaya Soft Claymorphism mobile-first yang hanya memerlukan No Gaji. Sertakan panel "Akaun Demo" boleh lipat (ketika mod mock) untuk menguji kesemua 12 role dan akaun multi-role.
2. Bina AuthContext dan Role/Unit Switcher supaya guru yang mempunyai lebih daripada 1 role/unit boleh bertukar paparan terus dari header tanpa log keluar.
3. Bina layout dashboard mobile-first dengan Bottom Navigation Bar pada telefon (<= 768px) dan Sidebar pada desktop, dengan menu yang berubah secara automatik mengikut role aktif menggunakan src/lib/permissions.ts.

```

**Kriteria Penerimaan:**

* Log masuk menggunakan No Gaji demo membawa pengguna ke `/dashboard`.

* Menukar role melalui Role Switcher mengemas kini menu Bottom Nav dan paparan dashboard secara serta-merta.

* Tiada limpahan melintang (*horizontal scroll*) pada skrin 375px.

### Fasa 2: Dashboard 12 Role, Maklumat Umum & Pusat Muat Turun (Frontend)

**Matlamat:** Menyiapkan paparan utama dashboard khusus bagi setiap kumpulan role serta modul umum yang boleh diakses oleh semua pengguna.

**Tugasan:**

* Bina komponen dashboard berbeza mengikut role aktif di `/dashboard`:

  * **Super Admin:** Ringkasan jumlah pengguna, jumlah laporan, aktiviti audit terkini.

  * **Admin:** Ringkasan bilangan unit koku (BB/KP/SP/SKP), jumlah pelajar berdaftar, guru penasihat, dan pautan pantas pendaftaran.

  * **TPPB & Ketua Penyelaras:** Kad KPI (laporan menunggu pengesahan, laporan sudah disahkan, peratus kehadiran purata, dan untuk Ketua Penyelaras: senarai Penyelaras yang masih ada laporan belum disemak + butang hantar peringatan).

  * **Penyelaras (BB/KP/SP/SKP):** Senarai laporan menunggu semakan bagi kategori mereka sahaja + pautan daftar ahli.

  * **Penasihat (BB/KP/SP/SKP):** Status **Rancangan Tahunan Koku** (dikunci/disahkan), butang pantas "Isi Laporan Pertemuan", ringkasan bilangan pertemuan & ahli unit.

* Bina halaman `/dashboard/maklumat-umum` dengan 3 tab mobile-first: **Pemakluman**, **Takwim Koku**, dan **Senarai Ahli Rumah Sukan** (dengan penapis Rumah Sukan dan carian `nama` / `no_maktab`).

* Bina halaman `/dashboard/muat-turun` untuk menyenaraikan borang PDF dengan butang muat turun pantas.

**Prompt untuk Claude Code:**

```
Laksanakan Fasa 2 daripada EXECUTION_PLAN_MRSM.md.
1. Bina paparan /dashboard yang berbeza mengikut role aktif (Super Admin, Admin, TPPB, Ketua Penyelaras, Penyelaras BB/KP/SP/SKP, dan Penasihat BB/KP/SP/SKP) dengan kad KPI Soft Claymorphism.
2. Bina halaman /dashboard/maklumat-umum yang mempunyai 3 tab: Pemakluman, Takwim Koku, dan Senarai Ahli Rumah Sukan (dengan penapis mengikut rumah sukan dan carian nama atau no_maktab).
3. Bina halaman /dashboard/muat-turun untuk guru penasihat memuat turun borang PDF yang disediakan.

```

**Kriteria Penerimaan:**

* Setiap role melihat dashboard dan metrik yang bertepatan dengan bidang kuasanya.

* Carian pelajar mengikut `no_maktab` dan penapis Rumah Sukan berfungsi lancar pada telefon.

### Fasa 3: Modul Admin, Super Admin & Import Pukal CSV/Excel (Frontend)

**Matlamat:** Menyiapkan keseluruhan UI pengurusan data induk (Admin) dan pengurusan pengguna/audit (Super Admin) termasuk fungsi import pukal.

**Tugasan:**

* Pasang `xlsx` (SheetJS) atau `papaparse` untuk membaca fail `.csv` / `.xlsx` di pelayar.

* Bina `/dashboard/super-admin`:

  * **Pengurusan Pengguna:** Tambah, kemas kini, nyahaktif/padam pengguna (`nama`, `no_gaji`, `email`, `jawatan`) dan tetapkan satu atau lebih role (`User_Roles`).

  * **Pengurusan Laporan:** Lihat semua laporan merentas kategori dan status.

  * **Audit Trail / Audit Logs:** Jadual/kad log aktiviti dengan penapis modul dan tarikh.

* Bina `/dashboard/admin`:

  * **Pendaftaran Elemen Koku:** Daftar unit bagi `BB`, `KP`, `SP`, dan `SKP`.

  * **Pendaftaran Guru Penasihat:** Tugaskan guru kepada unit koku (menyokong multi-unit).

  * **Pendaftaran Pelajar:** Borang individu (`no_maktab`, `nama`, `rumah_sukan`, opsyenal `tingkatan`, `kelas`) + **Modal Import Pukal CSV/Excel** dengan muat turun templat contoh, pengesahan duplikasi `no_maktab`, dan pratonton jadual sebelum simpan.

  * **Urus Maklumat Umum & Muat Turun:** Tambah/edit Pemakluman, Takwim Koku, dan senarai Borang PDF.

**Prompt untuk Claude Code:**

```
Laksanakan Fasa 3 daripada EXECUTION_PLAN_MRSM.md.
1. Pasang xlsx (SheetJS) dan bina utiliti src/lib/utils/csvParser.ts untuk membaca fail CSV/Excel serta jana fail templat muat turun.
2. Bina modul /dashboard/super-admin: CRUD pengguna (termasuk penetapan multi-role), senarai pengurusan semua laporan, dan paparan Audit Logs dengan penapis.
3. Bina modul /dashboard/admin: pendaftaran elemen kokurikulum (BB, KP, SP, SKP), penetapan guru penasihat ke unit, pendaftaran pelajar (medan wajib: no_maktab, nama; tambahan: rumah_sukan, opsyenal tingkatan/kelas) lengkap dengan Import Pukal CSV/Excel (pratonton + semakan duplikasi no_maktab), serta pengurusan Pemakluman, Takwim dan Muat Turun.

```

**Kriteria Penerimaan:**

* Admin boleh memuat naik fail CSV/Excel pelajar (`no_maktab`, `nama`, `rumah_sukan`), melihat pratonton, dan menyimpannya ke dalam data olokan.

* Super Admin boleh menambah guru dengan 2 role berbeza dan melihat rekod aksi tersebut dalam `Audit_Logs`.

### Fasa 4: Daftar Ahli, Rancangan Tahunan, Laporan Pertemuan & Semakan/Notifikasi (Frontend)

**Matlamat:** Menyiapkan keseluruhan aliran teras kokurikulum — daripada pendaftaran ahli dan Rancangan Tahunan hingga penghantaran laporan, kehadiran, semakan Penyelaras, pengesahan TPPB/Ketua Penyelaras, dan notifikasi peringatan.

**Tugasan:**

* Pasang `browser-image-compression` untuk pemampatan gambar di pelayar.

* Bina `/dashboard/ahli` (untuk semua Penasihat & Penyelaras BB/KP/SP/SKP):

  * Tarik senarai pelajar daripada data Admin dengan carian pantas `nama` atau `no_maktab` dan tanda pilih berbilang untuk didaftarkan ke unit.

* Bina `/dashboard/rancangan-tahunan`:

  * Guru Penasihat mengisi Rancangan Tahunan Koku bagi unitnya.

  * Penyelaras / Ketua Penyelaras / TPPB boleh menyemak dan mengesahkan Rancangan Tahunan tersebut.

* Bina `/dashboard/laporan/baru` (Mobile-First Form):

  * **Gating Check:** Jika `Rancangan_Tahunan` unit belum disahkan, paparkan kad amaran yang jelas dengan pautan terus ke halaman Rancangan Tahunan (kunci butang hantar laporan).

  * **Auto-Fill:** Jenis laporan (`BB`/`KP`/`SP`/`SKP`) dan medan "Disediakan oleh" (`Nama + Jawatan`) diisi automatik mengikut role/unit aktif.

  * **Medan Borang:** Tarikh, Bil. Pertemuan/Kali ke, Masa Mula, Masa Tamat, Objektif, Aktiviti.

  * **Kehadiran Pintar:** Auto-fetch senarai ahli unit dengan **semua ditanda HADIR secara lalai**; guru hanya *untick* pelajar yang tidak hadir (papar kaunter langsung contoh: `28 / 30 Hadir`).

  * **Muat Naik Gambar:** Sokong pemilihan berbilang gambar dari galeri/kamera telefon dengan auto-kompres ke bawah 400KB dan pratonton lakaran kecil (*thumbnail*).

* Bina `/dashboard/semakan`:

  * **Penyelaras (BB/KP/SP/SKP):** Menapis laporan mengikut kategori mereka sahaja; boleh klik "Selesai Semak" (`DISEMAK`) atau "Pulangkan untuk Pembetulan" (`PERLU_PEMBETULAN`) dengan ulasan.

  * **Ketua Penyelaras & TPPB:** Melihat laporan berstatus `DISEMAK` untuk klik "Sahkan Laporan" (`DISAHKAN`) atau pulangkan; sistem merekodkan siapa yang mengesahkan.

  * **Notifikasi Peringatan:** Ketua Penyelaras boleh klik butang "Hantar Peringatan" kepada Penyelaras yang masih ada laporan belum disemak, dan ikon loceng di header Penyelaras memaparkan lencana (*badge*) notifikasi dalam aplikasi.

**Prompt untuk Claude Code:**

```
Laksanakan Fasa 4 daripada EXECUTION_PLAN_MRSM.md.
1. Pasang browser-image-compression dan bina src/lib/utils/imageCompression.ts (maksimum 400KB).
2. Bina /dashboard/ahli untuk semua Penasihat dan Penyelaras (BB, KP, SP, SKP) menarik nama pelajar daripada senarai Admin menggunakan carian nama atau no_maktab.
3. Bina /dashboard/rancangan-tahunan lengkap dengan borang isi oleh Penasihat dan pengesahan oleh pihak penyemak/pengesah.
4. Bina borang /dashboard/laporan/baru yang mobile-first: kunci penghantaran jika Rancangan Tahunan unit belum disahkan; auto-isi kategori laporan dan penyedia (nama + jawatan); senarai kehadiran auto-fetch semua ahli ditanda hadir secara lalai (untick yang tidak hadir sahaja); dan muat naik gambar dengan auto-kompres.
5. Bina /dashboard/semakan untuk aliran Penyelaras (semak/pulangkan) dan Ketua Penyelaras ATAU TPPB (sahkan/pulangkan), serta ciri notifikasi peringatan dalam aplikasi daripada Ketua Penyelaras kepada Penyelaras.

```

**Kriteria Penerimaan:**

* Aliran penuh dari Penasihat → Penyelaras → Ketua Penyelaras/TPPB berfungsi hujung ke hujung dalam mod mock.

* Menyahpilih (*untick*) 2 pelajar daripada 10 ahli mengemas kini jumlah hadir kepada `8/10` secara langsung.

* Laporan tidak boleh dihantar jika Rancangan Tahunan unit belum berstatus disahkan.

### Fasa 5: Penjanaan PDF Laporan Rasmi & Semakan Responsif Menyeluruh

**Matlamat:** Melengkapkan fungsi eksport PDF rasmi untuk laporan yang telah disahkan dan menggilap responsif UI sebelum menyambungkan backend sebenar.

**Tugasan:**

* Bina komponen paparan/penjanaan PDF laporan rasmi MRSM (menggunakan `@react-pdf/renderer` atau halaman cetak berformat A4 dengan `@media print` yang kemas).

* Kandungan PDF rasmi: Kepala surat **Pembangunan Bakat MRSM**, Kategori & Nama Unit, Tarikh, Bil. Pertemuan, Masa Mula–Tamat, Ringkasan & Senarai Kehadiran (Hadir / Tidak Hadir), Objektif, Aktiviti, Grid Gambar Aktiviti, serta blok pengesahan 3 lajur (**Disediakan oleh**, **Disemak oleh**, **Disahkan oleh** beserta nama, jawatan, dan tarikh).

* Butang "Muat Turun / Cetak PDF" aktif bagi laporan berstatus `DISAHKAN`.

* Lakukan semakan visual mobile-first pada lebar skrin `375px`, `390px`, `768px`, dan `1280px`.

**Prompt untuk Claude Code:**

```
Laksanakan Fasa 5 daripada EXECUTION_PLAN_MRSM.md.
1. Bina modul eksport/cetak PDF laporan rasmi MRSM untuk laporan berstatus DISAHKAN (susun atur A4 kemas: tajuk rasmi, maklumat pertemuan, ringkasan kehadiran, objektif, aktiviti, gambar, dan blok tandatangan digital Disediakan / Disemak / Disahkan).
2. Semak semua halaman pada resolusi telefon (375px dan 390px) untuk memastikan tiada limpahan melintang, semua butang sekurang-kurangnya 44px tinggi, dan kontras teks mematuhi WCAG AA.

```

**Kriteria Penerimaan:**

* Laporan yang disahkan menghasilkan PDF A4 yang kemas tanpa gambar terpotong atau teks bertindih.

* Keseluruhan frontend sedia untuk demo kepada klien di Vercel walaupun masih dalam mod mock.

### Fasa 6: Integrasi Backend Google Sheets (12+ Tab), Google Drive & Auth Sebenar

**Matlamat:** Menyambungkan keseluruhan frontend yang telah siap ke Google Sheets dan Google Drive sebenar melalui Next.js API Routes tanpa mengubah komponen UI.

**Tugasan:**

* Pasang `googleapis` dan `jose` (untuk JWT HTTP-only session cookie).

* Sediakan pemboleh ubah persekitaran `.env.local` (pastikan Google Sheet dan kedua-dua folder Google Drive dikongsi sebagai **Editor** kepada `GOOGLE_SERVICE_ACCOUNT_EMAIL`):

```
DATA_PROVIDER=sheets
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEET_ID=1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ
GOOGLE_DRIVE_IMAGES_FOLDER_ID=1dzrQzn5gIYRysdAhRQqHDUc1oNlg45Om
GOOGLE_DRIVE_FORMS_FOLDER_ID=1TVbDyOQCAab931NjOdxn3Co3w_HQM9XO
SESSION_SECRET=jana-kunci-rawak-sekurang-kurangnya-32-aksara

```

* Bina `src/lib/google/sheets.ts`:

  * Fungsi baca/tulis berstruktur mengikut nama header (bukan indeks kolum keras) ke Google Sheet `1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ`.

  * Caching memori jangka pendek (15–30 saat) + invalidasi automatik selepas operasi tulis untuk mengelakkan had 60 permintaan/minit Google Sheets API.

* Bina `src/lib/google/drive.ts`:

  * Endpoint muat naik gambar laporan (yang sudah dimampatkan di klien) ke folder `1dzrQzn5gIYRysdAhRQqHDUc1oNlg45Om` dan fail PDF borang ke folder `1TVbDyOQCAab931NjOdxn3Co3w_HQM9XO`, serta memulangkan URL paparan.

* Bina Next.js API Routes dalam `src/app/api/`:

  * `/api/auth/login`, `/api/auth/logout`, `/api/auth/me` (dengan normalisasi No Gaji, rate limiting asas, HTTP-only cookie, dan log ke `Audit_Logs`).

  * `/api/users`, `/api/units`, `/api/students` (termasuk batch append untuk CSV import), `/api/members`, `/api/rancangan-tahunan`, `/api/reports`, `/api/notifications`, `/api/general`, `/api/downloads`, `/api/audit-logs`, `/api/upload`.

* Bina `src/lib/repositories/sheetsRepository.ts` yang memanggil API Routes di atas dan sambungkannya melalui `src/lib/repositories/index.ts`.

* Sediakan skrip inisialisasi `scripts/init-sheets.ts` untuk mencipta kesemua 13 tab dan baris header secara automatik pada Google Sheet `1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ`.

**Prompt untuk Claude Code:**

```
Laksanakan Fasa 6 daripada EXECUTION_PLAN_MRSM.md.
1. Pasang googleapis dan jose. Bina src/lib/google/sheets.ts (dengan caching ringkas untuk elak rate limit 60 req/min dan operasi batch append) serta src/lib/google/drive.ts untuk muat naik gambar laporan ke GOOGLE_DRIVE_IMAGES_FOLDER_ID (1dzrQzn5gIYRysdAhRQqHDUc1oNlg45Om) dan borang PDF ke GOOGLE_DRIVE_FORMS_FOLDER_ID (1TVbDyOQCAab931NjOdxn3Co3w_HQM9XO).
2. Bina semua Next.js API Routes dalam src/app/api/ dengan semakan sesi HTTP-only cookie (jose), rate limiting asas pada /api/auth/login, semakan kebenaran role di bahagian server, dan rakaman automatik ke tab Audit_Logs.
3. Implementasikan src/lib/repositories/sheetsRepository.ts supaya sepadan dengan kontrak mockRepository.ts tanpa perlu mengubah komponen UI sedia ada.
4. Sediakan skrip scripts/init-sheets.ts untuk membina kesemua tab dan baris header pada GOOGLE_SHEET_ID (1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ) secara automatik, serta fail .env.example dengan ID sebenar yang telah ditetapkan.

```

**Kriteria Penerimaan:**

* Menukar `DATA_PROVIDER=sheets` membolehkan semua operasi CRUD, import CSV pelajar, muat naik gambar ke folder Drive gambar, muat naik borang ke folder Drive PDF, dan pengesahan laporan disimpan terus ke Google Sheets.

* Kunci Service Account Google tidak pernah muncul dalam bundle klien (`next build`).

### Fasa 7: Pengujian End-to-End (12 Role) & Pelancaran ke Vercel

**Matlamat:** Mengesahkan kestabilan sistem dalam persekitaran produksi sebenar di Vercel bersama repositori GitHub, Google Sheets, dan Google Drive klien.

**Tugasan:**

* Jalankan ujian aliran penuh (*end-to-end*) menggunakan Google Sheet `1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ`:

  1. Super Admin cipta akaun pengguna multi-role dan sahkan rekod muncul dalam `Audit_Logs`.

  2. Admin daftar elemen BB, KP, SP, SKP, tetapkan guru penasihat, dan import 50 pelajar (`no_maktab`, `nama`, `rumah_sukan`) melalui CSV.

  3. Penasihat log masuk dengan No Gaji, daftar ahli unit, cuba isi laporan (sahkan ia dikunci), kemudian isi Rancangan Tahunan.

  4. Penyelaras/Pengurusan sahkan Rancangan Tahunan.

  5. Penasihat isi Laporan Pertemuan pertama (untick 3 pelajar tidak hadir, muat naik 2 gambar dari telefon) dan hantar; sahkan gambar masuk ke folder Drive `1dzrQzn5gIYRysdAhRQqHDUc1oNlg45Om`.

  6. Ketua Penyelaras hantar notifikasi peringatan kepada Penyelaras; Penyelaras lihat notifikasi dan semak laporan (`DISEMAK`).

  7. TPPB atau Ketua Penyelaras sahkan laporan (`DISAHKAN`), dan eksport PDF laporan rasmi.

* Sambungkan repositori GitHub `https://github.com/biyamin23/pemb_bakat_2026` ke **Vercel** dan tetapkan semua Environment Variables (pastikan `\n` dalam `GOOGLE_PRIVATE_KEY` dikendalikan dengan `.replace(/\\n/g, '\n')`).

* Lancarkan ke Vercel dan uji secara langsung pada peranti Android dan iOS sebenar.

**Prompt untuk Claude Code:**

```
Laksanakan Fasa 7 daripada EXECUTION_PLAN_MRSM.md.
1. Semak pengendalian GOOGLE_PRIVATE_KEY (sokong format newline Vercel), had saiz payload muat naik gambar pada Vercel Serverless (pastikan imej termampat di bawah 400KB), dan konfigurasi next.config.ts untuk domain imej Google Drive.
2. Jalankan npm run lint dan npm run build bagi memastikan tiada ralat atau amaran kritikal, kemudian push ke https://github.com/biyamin23/pemb_bakat_2026.
3. Sediakan fail DEPLOYMENT_CHECKLIST.md ringkas untuk panduan serahan kepada klien MRSM (setup Google Cloud Service Account, perkongsian Editor pada Google Sheet dan kedua-dua folder Google Drive, serta pemboleh ubah Vercel).

```

**Kriteria Penerimaan:**

* `npm run build` lulus 100% di Vercel tanpa ralat persekitaran.

* Semua aliran kerja 12 role berfungsi lancar pada pelayar telefon Android dan iOS sebenar.