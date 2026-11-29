/**
 * Pembangunan Bakat MRSM — penerima muat naik Google Drive.
 *
 * Dijalankan sebagai PEMILIK folder (Deploy → Web app → Execute as: Me), jadi fail disimpan
 * menggunakan kuota storan akaun itu. Tiada token yang tamat tempoh.
 * Server aplikasi menghantar fail bersama UPLOAD_SECRET; permintaan tanpa kunci yang betul ditolak.
 *
 * Persediaan (lihat SETUP_GOOGLE.md):
 * 1. Project Settings → Script properties → tambah UPLOAD_SECRET (sama dengan
 *    APPS_SCRIPT_UPLOAD_SECRET dalam .env.local / Vercel).
 * 2. Deploy → New deployment → Web app; Execute as: Me; Who has access: Anyone.
 * 3. Salin URL "/exec" ke APPS_SCRIPT_UPLOAD_URL.
 */

// Folder Drive aplikasi (sama seperti GOOGLE_DRIVE_*_FOLDER_ID).
var FOLDERS = {
  gambar: '1dzrQzn5gIYRysdAhRQqHDUc1oNlg45Om',
  borang: '1TVbDyOQCAab931NjOdxn3Co3w_HQM9XO',
};
var TYPES = {
  gambar: ['image/jpeg', 'image/png', 'image/webp'],
  borang: ['application/pdf'],
};
var MAX_BYTES = {
  gambar: 410 * 1024,
  borang: 4 * 1024 * 1024,
};

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('UPLOAD_SECRET');
    if (!secret || secret.length < 32 || req.secret !== secret) return reply({ error: 'Tidak dibenarkan.' });

    if (req.action === 'ping') {
      return reply({
        ok: true,
        folders: Object.keys(FOLDERS).map(function (k) {
          return k + ': ' + DriveApp.getFolderById(FOLDERS[k]).getName();
        }),
      });
    }

    var jenis = req.jenis;
    if (!FOLDERS[jenis]) return reply({ error: 'Jenis muat naik tidak sah.' });
    if (TYPES[jenis].indexOf(req.mimeType) === -1) return reply({ error: 'Jenis fail tidak dibenarkan.' });
    var bytes = Utilities.base64Decode(req.data);
    if (bytes.length > MAX_BYTES[jenis]) return reply({ error: 'Fail terlalu besar.' });

    var name = String(req.name || 'fail').replace(/[^\w.\- ]+/g, '_').slice(0, 120);
    var file = DriveApp.getFolderById(FOLDERS[jenis]).createFile(Utilities.newBlob(bytes, req.mimeType, name));
    return reply({ id: file.getId() });
  } catch (err) {
    return reply({ error: 'Ralat Apps Script: ' + err });
  }
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
