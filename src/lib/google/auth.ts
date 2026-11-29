import "server-only";
import { JWT } from "google-auth-library";

/** Reads a required server environment variable. */
export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Pemboleh ubah persekitaran ${name} belum ditetapkan.`);
  return value;
}

let client: JWT | null = null;

/**
 * Service Account credentials for Sheets and Drive reads. The private key is read on the server
 * only; Vercel stores "\n" as two characters, so they are turned back into newlines.
 * Service Account keys do not expire.
 */
export function googleAuth(): JWT {
  client ??= new JWT({
    email: env("GOOGLE_SERVICE_ACCOUNT_EMAIL"),
    key: env("GOOGLE_PRIVATE_KEY").replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets", "https://www.googleapis.com/auth/drive"],
  });
  return client;
}
