# Persediaan Google Sheets & Google Drive

Panduan menyambungkan aplikasi kepada Google Sheet dan dua folder Google Drive sebenar
(`DATA_PROVIDER=sheets`). Tanpa langkah ini aplikasi berjalan dalam mod mock (data contoh).

> **Keselamatan:** kunci Service Account ialah kata laluan kepada data pelajar dan guru.
> Jangan hantar melalui WhatsApp/emel/chat, jangan commit ke GitHub. Simpan hanya dalam
> `.env.local` (komputer pembangun) dan Environment Variables Vercel.

## 1. Cipta Service Account

1. Buka <https://console.cloud.google.com/> → cipta projek baharu (cth. `pembangunan-bakat-mrsm`).
2. **APIs & Services → Library**: aktifkan **Google Sheets API** dan **Google Drive API**.
3. **IAM & Admin → Service Accounts → Create service account** (nama cth. `pb-mrsm-app`). Tiada peranan projek diperlukan.
4. Buka akaun itu → **Keys → Add key → Create new key → JSON**. Fail JSON dimuat turun sekali sahaja; simpan dengan selamat.
5. Salin emel Service Account (`...@...iam.gserviceaccount.com`).

## 2. Kongsi Sheet dan folder

Kongsi **Google Sheet** sebagai **Editor** kepada emel Service Account:

| Item | ID |
| --- | --- |
| Google Sheet | `1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ` |
| Folder gambar laporan | `1dzrQzn5gIYRysdAhRQqHDUc1oNlg45Om` |
| Folder borang PDF | `1TVbDyOQCAab931NjOdxn3Co3w_HQM9XO` |

Dua folder Drive berada dalam **My Drive**. Service Account tiada kuota storan di situ
(ralat *"Service Accounts do not have storage quota"*), jadi muat naik ke Drive menggunakan
**akaun Google pemilik folder** melalui OAuth (langkah 2A). Sheet kekal menggunakan Service Account.

> Disyorkan: folder dimiliki oleh **akaun Google khas sekolah/unit** (bukan akaun peribadi guru),
> kerana token OAuth memberi aplikasi akses ke Drive akaun itu, dan gambar menggunakan kuota storannya.

## 2A. Kebenaran Drive akaun pemilik folder (sekali sahaja)

1. Dalam projek Google Cloud yang sama: **APIs & Services → OAuth consent screen**
   - User type: **External**; isi nama aplikasi (cth. *Pembangunan Bakat MRSM*) dan emel sokongan.
   - Tambah emel akaun pemilik folder sebagai *test user*, kemudian tekan **Publish app** →
     status **In production**. (Dalam status *Testing*, token tamat selepas 7 hari dan muat naik akan gagal.)
     Aplikasi tidak perlu disahkan oleh Google kerana hanya akaun pemilik yang log masuk;
     skrin "Google hasn't verified this app" boleh diteruskan melalui *Advanced → Go to …*.
2. **Credentials → Create credentials → OAuth client ID → Desktop app**. Salin Client ID dan
   Client Secret ke `.env.local` (`GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`).
3. Jalankan, dan log masuk dengan akaun **pemilik** kedua-dua folder:

   ```powershell
   npm run drive-auth
   ```

   Skrip menyemak akses tulis ke kedua-dua folder dan memaparkan `GOOGLE_OAUTH_REFRESH_TOKEN=…`.
   Salin baris itu ke `.env.local`. Rahsiakan token ini seperti kata laluan.
4. Untuk membatalkan akses kelak: <https://myaccount.google.com/permissions> → buang aplikasi ini.

Jika kemudian folder dipindahkan ke **Shared Drive** (Google Workspace), kosongkan tiga nilai
`GOOGLE_OAUTH_*`, tambah Service Account sebagai *Content manager* Shared Drive, dan kemas kini ID folder.

## 3. Isi `.env.local`

Salin `.env.example` → `.env.local`, kemudian isi:

- `GOOGLE_SERVICE_ACCOUNT_EMAIL` — emel Service Account.
- `GOOGLE_PRIVATE_KEY` — nilai `private_key` dari fail JSON, dalam tanda petik, dengan `\n` dikekalkan.
- `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN` — dari langkah 2A.
- `SESSION_SECRET` — kunci rawak ≥ 32 aksara:
  `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
- Biarkan `DATA_PROVIDER=mock` buat sementara.

## 4. Sediakan Sheet dan Super Admin pertama

```powershell
npm run init-sheets -- --admin 100101 "Nama Super Admin"
```

Skrip ini selamat dijalankan berulang kali:
- mencipta tab yang tiada (13 tab) dan baris pengepala, serta membekukan baris 1;
- menambah lajur yang tiada di hujung pengepala sedia ada (tidak memadam data);
- mencipta Super Admin pertama **hanya jika** tab `Users` masih kosong;
- menyemak akses tulis ke dua folder Drive (menggunakan token pemilik jika ada).

## 5. Tukar ke Google Sheets

Dalam `.env.local` tetapkan `DATA_PROVIDER=sheets`, kemudian mulakan semula pelayan
(`npm run dev`). Log masuk dengan No Gaji Super Admin dari langkah 4, kemudian daftar pengguna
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
