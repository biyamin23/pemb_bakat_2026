# Persediaan Google Sheets & Google Drive

Panduan menyambungkan aplikasi kepada Google Sheet dan dua folder Google Drive sebenar
(`DATA_PROVIDER=sheets`). Tanpa langkah ini aplikasi berjalan dalam mod mock (data contoh).

Tiada token yang tamat tempoh dalam persediaan ini:
- **Sheets** dan **bacaan fail Drive** guna **Service Account** (kunci tidak tamat).
- **Muat naik ke Drive** guna **Apps Script** yang dijalankan sebagai pemilik folder (tidak tamat).

> **Keselamatan:** kunci Service Account dan `APPS_SCRIPT_UPLOAD_SECRET` ialah kata laluan kepada
> data pelajar dan guru. Jangan hantar melalui WhatsApp/emel/chat, jangan commit ke GitHub.
> Simpan hanya dalam `.env.local` (komputer pembangun) dan Environment Variables Vercel.

> Disyorkan: Sheet dan kedua-dua folder dimiliki oleh **akaun Google khas sekolah/unit**
> (bukan akaun peribadi guru), kerana gambar menggunakan kuota storan akaun itu dan
> Apps Script berjalan atas nama akaun itu.

## 1. Cipta Service Account

1. Buka <https://console.cloud.google.com/> → cipta projek baharu (cth. `pembangunan-bakat-mrsm`).
2. **APIs & Services → Library**: aktifkan **Google Sheets API** dan **Google Drive API**.
3. **IAM & Admin → Service Accounts → Create service account** (nama cth. `pb-mrsm-app`). Tiada peranan projek diperlukan.
4. Buka akaun itu → **Keys → Add key → Create new key → JSON**. Fail JSON dimuat turun sekali sahaja; simpan dengan selamat.
5. Salin emel Service Account (`...@...iam.gserviceaccount.com`).

## 2. Kongsi Sheet dan folder kepada Service Account

| Item | ID | Akses |
| --- | --- | --- |
| Google Sheet | `1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ` | **Editor** |
| Folder gambar laporan | `1dzrQzn5gIYRysdAhRQqHDUc1oNlg45Om` | **Viewer** |
| Folder borang PDF | `1TVbDyOQCAab931NjOdxn3Co3w_HQM9XO` | **Viewer** |

Nyahtanda *Notify people* semasa berkongsi.

## 3. Apps Script untuk muat naik (folder dalam My Drive)

Service Account tiada kuota storan dalam My Drive, jadi ia tidak boleh mencipta fail di situ.
Fail dimuat naik melalui Apps Script yang dijalankan oleh **pemilik folder**:

1. Log masuk sebagai pemilik folder → buka <https://script.google.com> → **New project**,
   namakan *PB MRSM Muat Naik*.
2. Gantikan kandungan `Code.gs` dengan kandungan fail [`apps-script/Code.gs`](apps-script/Code.gs)
   (semak ID folder di bahagian atas sepadan dengan folder anda) → **Save**.
3. **Project Settings (⚙) → Script properties → Add script property**:
   `UPLOAD_SECRET` = nilai `APPS_SCRIPT_UPLOAD_SECRET` dari `.env.local`.
4. **Deploy → New deployment → ⚙ Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone** (permintaan tanpa `UPLOAD_SECRET` yang betul ditolak)
   - **Deploy** → **Authorize access** → pilih akaun pemilik → *Advanced → Go to … (unsafe)* →
     **Allow** (ini skrip anda sendiri; kebenaran ini tidak tamat tempoh).
5. Salin **Web app URL** (berakhir `/exec`) ke `.env.local` sebagai `APPS_SCRIPT_UPLOAD_URL`.

Jika kod Apps Script dikemas kini kelak: **Deploy → Manage deployments → ✏ → Version: New version → Deploy**
(URL kekal sama).

Jika folder kemudian dipindahkan ke **Shared Drive** (Google Workspace), kosongkan
`APPS_SCRIPT_UPLOAD_URL`, tambah Service Account sebagai *Content manager* Shared Drive dan
kemas kini ID folder; Service Account akan memuat naik terus.

## 4. Isi `.env.local`

Salin `.env.example` → `.env.local`, kemudian isi:

- `GOOGLE_SERVICE_ACCOUNT_EMAIL` — emel Service Account.
- `GOOGLE_PRIVATE_KEY` — nilai `private_key` dari fail JSON, dalam tanda petik, dengan `\n` dikekalkan.
- `APPS_SCRIPT_UPLOAD_URL`, `APPS_SCRIPT_UPLOAD_SECRET` — dari langkah 3.
- `SESSION_SECRET` dan `APPS_SCRIPT_UPLOAD_SECRET` — kunci rawak ≥ 32 aksara:
  `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
- Biarkan `DATA_PROVIDER=mock` buat sementara.

## 5. Sediakan Sheet dan Super Admin pertama

```powershell
npm run init-sheets -- --admin 100101 "Nama Super Admin"
```

Skrip ini selamat dijalankan berulang kali:
- mencipta tab yang tiada (13 tab) dan baris pengepala, serta membekukan baris 1;
- menambah lajur yang tiada di hujung pengepala sedia ada (tidak memadam data);
- mencipta Super Admin pertama **hanya jika** tab `Users` masih kosong;
- menyemak Service Account boleh membaca kedua-dua folder, dan Apps Script menerima `UPLOAD_SECRET`.

## 6. Tukar ke Google Sheets

Dalam `.env.local` tetapkan `DATA_PROVIDER=sheets`, kemudian mulakan semula pelayan
(`npm run dev`). Log masuk dengan No Gaji Super Admin dari langkah 5, kemudian daftar pengguna
lain melalui **Pengguna**, dan unit/pelajar melalui **Admin**.

## Nota operasi

- **Jangan namakan semula pengepala** atau tab. Susunan lajur boleh diubah; lajur tambahan anda dikekalkan.
- Lajur senarai (`gambar_urls`, `senarai_tidak_hadir_no_maktab`) menyimpan satu item setiap baris dalam sel.
- Had Google Sheets API ≈ 60 permintaan/minit. Aplikasi membaca semua tab dalam satu permintaan,
  menyimpannya dalam cache 20 saat, dan import pukal ditulis sekali gus. Perubahan terus dalam
  Sheet mungkin mengambil masa sehingga 20 saat untuk kelihatan dalam aplikasi.
- Gambar dan borang kekal **peribadi** dalam Drive; aplikasi menghidangkannya melalui
  `/api/fail/[id]` hanya kepada pengguna yang log masuk.
- Sesi log masuk tamat apabila pelayar ditutup atau selepas 12 jam. Had cubaan log masuk
  (8 cubaan / 15 minit bagi setiap No Gaji) dikira bagi setiap pelayan.
- Semua tindakan tulis dijalankan dan disemak kebenarannya di pelayan, dan direkodkan dalam `Audit_Logs`.
- Jika `UPLOAD_SECRET` perlu ditukar: jana nilai baharu, kemas kini Script property **dan**
  `APPS_SCRIPT_UPLOAD_SECRET` (local + Vercel) serentak.
