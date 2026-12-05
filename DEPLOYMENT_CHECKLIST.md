# Senarai Semak Serahan — Pembangunan Bakat MRSM

Panduan ringkas untuk menyerahkan dan menyelenggara sistem. Langkah terperinci Google:
[SETUP_GOOGLE.md](SETUP_GOOGLE.md).

> **Keselamatan:** nilai pemboleh ubah di bawah ialah kata laluan kepada data pelajar dan guru.
> Jangan hantar melalui WhatsApp/emel/chat dan jangan commit ke GitHub.

## 1. Google (sekali sahaja)

- [ ] Projek Google Cloud dengan **Google Sheets API** dan **Google Drive API** diaktifkan.
- [ ] Service Account dicipta; kunci JSON disimpan dengan selamat (bukan dalam folder Downloads).
- [ ] Google Sheet dikongsi kepada emel Service Account sebagai **Editor**.
- [ ] Folder gambar dan folder borang dikongsi kepada Service Account sebagai **Viewer**.
- [ ] Apps Script *PB MRSM Muat Naik* ([`apps-script/Code.gs`](apps-script/Code.gs)) dideploy
      sebagai Web app (*Execute as: Me*, *Anyone*) oleh **pemilik folder**, dengan Script property
      `UPLOAD_SECRET`.
- [ ] `npm run init-sheets` menunjukkan ✓ bagi kedua-dua folder dan "Apps Script muat naik: aktif".

## 2. Vercel

- [ ] Projek Vercel disambung ke repositori GitHub `biyamin23/pemb_bakat_2026` (cabang `main`
      dideploy automatik ke produksi).
- [ ] Environment Variables (Production) ditetapkan:

| Pemboleh ubah | Nilai |
| --- | --- |
| `DATA_PROVIDER` | `sheets` |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | emel Service Account |
| `GOOGLE_PRIVATE_KEY` | `private_key` dari fail JSON (dengan `\n`; aplikasi menukarnya kepada baris baharu) |
| `GOOGLE_SHEET_ID` | `1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ` |
| `GOOGLE_DRIVE_IMAGES_FOLDER_ID` | `1dzrQzn5gIYRysdAhRQqHDUc1oNlg45Om` |
| `GOOGLE_DRIVE_FORMS_FOLDER_ID` | `1TVbDyOQCAab931NjOdxn3Co3w_HQM9XO` |
| `APPS_SCRIPT_UPLOAD_URL` | URL web app Apps Script (berakhir `/exec`) |
| `APPS_SCRIPT_UPLOAD_SECRET` | sama dengan Script property `UPLOAD_SECRET` |
| `SESSION_SECRET` | kunci rawak ≥ 32 aksara |

- [ ] Selepas menukar pemboleh ubah: **Deployments → Redeploy** (nilai baharu hanya terpakai selepas deploy semula).

## 3. Semakan selepas deploy

- [ ] Log masuk dengan No Gaji Super Admin; rekod `LOGIN` muncul dalam tab `Audit_Logs`.
- [ ] Daftar pengguna, unit dan pelajar (import CSV) melalui menu **Admin** / **Pengguna**.
- [ ] Penasihat: Rancangan Tahunan → disahkan → Laporan Pertemuan dengan gambar → dihantar.
- [ ] Gambar muncul dalam folder Drive gambar; laporan boleh dicetak/disimpan sebagai PDF.
- [ ] Uji pada telefon Android dan iPhone sebenar (Chrome dan Safari).

## 4. Penyelenggaraan

- **Tukar kunci:** jana nilai baharu
  (`node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`), kemas kini
  di Vercel (dan Script property bagi `UPLOAD_SECRET`), kemudian Redeploy. Menukar `SESSION_SECRET`
  melog keluar semua pengguna.
- **Kunci Service Account bocor:** Google Cloud → Service Accounts → Keys → padam kunci lama,
  cipta kunci baharu, kemas kini `GOOGLE_PRIVATE_KEY` di Vercel, Redeploy.
- **Kod Apps Script dikemas kini:** Deploy → Manage deployments → ✏ → New version (URL kekal).
- **Jangan namakan semula** tab atau pengepala lajur dalam Google Sheet.
- Tiada token yang tamat tempoh: kunci Service Account dan Apps Script kekal sah sehingga dipadam.
