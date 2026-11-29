/**
 * Prepares the Google Sheet for DATA_PROVIDER=sheets. Safe to run more than once.
 *
 *   npm run init-sheets                                  # tabs, headers, folder check
 *   npm run init-sheets -- --admin 100101 "Nama Penuh"   # also create the first Super Admin
 *
 * Reads .env.local (GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, GOOGLE_SHEET_ID,
 * GOOGLE_DRIVE_IMAGES_FOLDER_ID, GOOGLE_DRIVE_FORMS_FOLDER_ID).
 * - Creates any of the 13 tabs that are missing and writes the header row.
 * - Adds missing header columns at the end of an existing header row (never deletes data).
 * - Freezes row 1 on every tab.
 * - Checks the Service Account can reach both Drive folders and the Apps Script uploader answers.
 */
import { drive as driveApi } from "@googleapis/drive";
import { sheets as sheetsApi } from "@googleapis/sheets";
import { JWT } from "google-auth-library";
import { headersOf } from "../src/lib/schema";
import { TABLE_NAMES } from "../src/lib/types";

function env(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`✗ ${name} belum ditetapkan dalam .env.local`);
    process.exit(1);
  }
  return value;
}

const auth = new JWT({
  email: env("GOOGLE_SERVICE_ACCOUNT_EMAIL"),
  key: env("GOOGLE_PRIVATE_KEY").replace(/\\n/g, "\n"),
  scopes: ["https://www.googleapis.com/auth/spreadsheets", "https://www.googleapis.com/auth/drive"],
});
const sheets = sheetsApi({ version: "v4", auth });
const drive = driveApi({ version: "v3", auth });
// Set when the folders are in a personal My Drive: uploads go through the owner's Apps Script.
const appsScriptUrl = process.env.APPS_SCRIPT_UPLOAD_URL;
const spreadsheetId = env("GOOGLE_SHEET_ID");

function columnLetter(index: number): string {
  let s = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

async function ensureTabs(): Promise<void> {
  const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: "properties.title,sheets.properties" });
  console.log(`Sheet: ${meta.data.properties?.title}`);
  const existing = new Set((meta.data.sheets ?? []).map((s) => s.properties?.title));
  const missing = TABLE_NAMES.filter((t) => !existing.has(t));
  if (missing.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: missing.map((title) => ({ addSheet: { properties: { title } } })) },
    });
    console.log(`✓ Tab baharu: ${missing.join(", ")}`);
  }

  const res = await sheets.spreadsheets.values.batchGet({ spreadsheetId, ranges: TABLE_NAMES.map((t) => `'${t}'!1:1`) });
  const updates: { range: string; values: string[][] }[] = [];
  TABLE_NAMES.forEach((table, i) => {
    const current = ((res.data.valueRanges?.[i]?.values?.[0] ?? []) as unknown[]).map((h) => String(h).trim());
    const wanted = headersOf(table);
    if (current.filter(Boolean).length === 0) {
      updates.push({ range: `'${table}'!A1`, values: [wanted] });
      console.log(`✓ ${table}: pengepala ditulis (${wanted.length} lajur)`);
      return;
    }
    const add = wanted.filter((h) => !current.includes(h));
    if (add.length > 0) {
      updates.push({ range: `'${table}'!${columnLetter(current.length)}1`, values: [add] });
      console.log(`✓ ${table}: lajur ditambah di hujung — ${add.join(", ")}`);
    } else {
      console.log(`· ${table}: pengepala lengkap`);
    }
  });
  if (updates.length > 0) {
    await sheets.spreadsheets.values.batchUpdate({ spreadsheetId, requestBody: { valueInputOption: "RAW", data: updates } });
  }

  const after = await sheets.spreadsheets.get({ spreadsheetId, fields: "sheets.properties" });
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: (after.data.sheets ?? [])
        .filter((s) => TABLE_NAMES.includes(s.properties?.title as never))
        .map((s) => ({
          updateSheetProperties: {
            properties: { sheetId: s.properties!.sheetId!, gridProperties: { frozenRowCount: 1 } },
            fields: "gridProperties.frozenRowCount",
          },
        })),
    },
  });
}

async function createAdmin(noGaji: string, nama: string): Promise<void> {
  const users = await sheets.spreadsheets.values.get({ spreadsheetId, range: "'Users'!A2:A" });
  if ((users.data.values ?? []).some((r) => r[0])) {
    console.log("· Tab Users sudah ada pengguna — Super Admin tidak dicipta. Gunakan aplikasi untuk menambah pengguna.");
    return;
  }
  const userId = `users-${crypto.randomUUID().slice(0, 8)}`;
  const row = (table: (typeof TABLE_NAMES)[number], values: Record<string, string>) => headersOf(table).map((h) => values[h] ?? "");
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: "'Users'!A1",
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [row("Users", { user_id: userId, no_gaji: noGaji.replace(/\s+/g, "").toUpperCase(), nama, email: "", jawatan: "Super Admin", aktif: "TRUE" })] },
  });
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: "'User_Roles'!A1",
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [row("User_Roles", { assignment_id: `user_roles-${crypto.randomUUID().slice(0, 8)}`, user_id: userId, role: "SUPER_ADMIN" })] },
  });
  console.log(`✓ Super Admin dicipta: ${nama} (No Gaji ${noGaji})`);
}

async function checkFolder(label: string, id: string): Promise<void> {
  const sa = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  try {
    const f = await drive.files.get({ fileId: id, fields: "name,mimeType,driveId,capabilities(canAddChildren)", supportsAllDrives: true });
    if (f.data.mimeType !== "application/vnd.google-apps.folder") return console.log(`✗ ${label}: ID ini bukan folder.`);
    if (appsScriptUrl) return console.log(`✓ ${label} "${f.data.name}": boleh dibaca oleh Service Account (muat naik melalui Apps Script).`);
    if (!f.data.capabilities?.canAddChildren) return console.log(`✗ ${label} "${f.data.name}": Service Account belum diberi akses Editor.`);
    console.log(
      f.data.driveId
        ? `✓ ${label} "${f.data.name}": boleh ditulis (Shared Drive).`
        : `! ${label} "${f.data.name}": dalam My Drive tetapi APPS_SCRIPT_UPLOAD_URL belum ditetapkan. Muat naik akan gagal (kuota Service Account) — lihat SETUP_GOOGLE.md.`,
    );
  } catch (e) {
    console.log(`✗ ${label}: tidak boleh diakses (${(e as Error).message}). Kongsi folder kepada ${sa} (Viewer sudah memadai jika guna Apps Script).`);
  }
}

/** Checks the Apps Script uploader answers and accepts the shared secret. */
async function checkAppsScript(): Promise<void> {
  if (!appsScriptUrl) return;
  try {
    const res = await fetch(appsScriptUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "ping", secret: env("APPS_SCRIPT_UPLOAD_SECRET") }),
      redirect: "follow",
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; folders?: string[]; error?: string } | null;
    if (data?.ok) console.log(`✓ Apps Script muat naik: aktif (${data.folders?.join("; ")})`);
    else console.log(`✗ Apps Script muat naik: ${data?.error ?? `respons tidak sah (${res.status})`}`);
  } catch (e) {
    console.log(`✗ Apps Script muat naik: tidak dapat dihubungi (${(e as Error).message})`);
  }
}

async function main() {
  await ensureTabs();
  const i = process.argv.indexOf("--admin");
  if (i !== -1) {
    const [noGaji, nama] = process.argv.slice(i + 1, i + 3);
    if (!noGaji || !nama) throw new Error('Guna: npm run init-sheets -- --admin <no_gaji> "<nama>"');
    await createAdmin(noGaji, nama);
  }
  await checkFolder("Folder gambar", env("GOOGLE_DRIVE_IMAGES_FOLDER_ID"));
  await checkFolder("Folder borang", env("GOOGLE_DRIVE_FORMS_FOLDER_ID"));
  await checkAppsScript();
  console.log("Selesai.");
}

main().catch((e) => {
  console.error("✗", e.message ?? e);
  process.exit(1);
});
