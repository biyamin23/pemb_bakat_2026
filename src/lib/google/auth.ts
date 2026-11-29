import "server-only";
import { JWT, OAuth2Client } from "google-auth-library";

/** Reads a required server environment variable. */
export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Pemboleh ubah persekitaran ${name} belum ditetapkan.`);
  return value;
}

let client: JWT | null = null;

/**
 * Service Account credentials for Sheets and Drive. The private key is read on the server
 * only; Vercel stores "\n" as two characters, so they are turned back into newlines.
 */
export function googleAuth(): JWT {
  client ??= new JWT({
    email: env("GOOGLE_SERVICE_ACCOUNT_EMAIL"),
    key: env("GOOGLE_PRIVATE_KEY").replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets", "https://www.googleapis.com/auth/drive"],
  });
  return client;
}

let driveClient: JWT | OAuth2Client | null = null;

/**
 * Credentials for Google Drive uploads and file reads.
 * - Folders in a personal My Drive: a Service Account has no storage quota there, so Drive
 *   calls use the folder owner's OAuth refresh token (GOOGLE_OAUTH_*, from `npm run drive-auth`).
 * - Folders in a Shared Drive: leave GOOGLE_OAUTH_* empty and the Service Account is used.
 */
export function driveAuth(): JWT | OAuth2Client {
  if (driveClient) return driveClient;
  const refreshToken = process.env.GOOGLE_OAUTH_REFRESH_TOKEN;
  if (refreshToken) {
    const oauth = new OAuth2Client({
      clientId: env("GOOGLE_OAUTH_CLIENT_ID"),
      clientSecret: env("GOOGLE_OAUTH_CLIENT_SECRET"),
    });
    oauth.setCredentials({ refresh_token: refreshToken });
    driveClient = oauth;
  } else {
    driveClient = googleAuth();
  }
  return driveClient;
}
