/**
 * One-time Google sign-in for Drive uploads when the photo/form folders are in a personal
 * My Drive (a Service Account has no storage quota there).
 *
 *   npm run drive-auth            # prints the refresh token
 *   npm run drive-auth -- --save  # writes it into .env.local without printing it
 *
 * Needs GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET in .env.local (OAuth client of
 * type "Desktop app"). Sign in with the Google account that OWNS both folders. The script
 * prints a refresh token: put it in .env.local (and Vercel) as GOOGLE_OAUTH_REFRESH_TOKEN.
 * Uses the loopback flow on 127.0.0.1 with PKCE and a random state value.
 */
import { exec } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { drive as driveApi } from "@googleapis/drive";
import { CodeChallengeMethod, OAuth2Client } from "google-auth-library";

function env(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`✗ ${name} belum ditetapkan dalam .env.local (lihat SETUP_GOOGLE.md).`);
    process.exit(1);
  }
  return value;
}

const SCOPE = "https://www.googleapis.com/auth/drive";

function openBrowser(url: string): void {
  const cmd = process.platform === "win32" ? `start "" "${url}"` : process.platform === "darwin" ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => undefined);
}

async function main() {
  const clientId = env("GOOGLE_OAUTH_CLIENT_ID");
  const clientSecret = env("GOOGLE_OAUTH_CLIENT_SECRET");

  const server = http.createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const redirectUri = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const oauth = new OAuth2Client({ clientId, clientSecret, redirectUri });
  const { codeVerifier, codeChallenge } = await oauth.generateCodeVerifierAsync();
  const state = crypto.randomUUID();
  const url = oauth.generateAuthUrl({
    access_type: "offline",
    prompt: "consent", // always return a refresh token
    scope: [SCOPE],
    state,
    code_challenge_method: CodeChallengeMethod.S256,
    code_challenge: codeChallenge,
  });

  console.log("\nLog masuk dengan akaun Google PEMILIK kedua-dua folder Drive.");
  console.log("Jika pelayar tidak terbuka sendiri, buka pautan ini:\n");
  console.log(url + "\n");
  openBrowser(url);

  const code = await new Promise<string>((resolve, reject) => {
    server.on("request", (req, res) => {
      const params = new URL(req.url ?? "/", redirectUri).searchParams;
      const done = (message: string) => {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(`<p style="font-family:sans-serif">${message}</p>`);
      };
      if (!params.has("code") && !params.has("error")) return done("Menunggu…");
      if (params.get("state") !== state) {
        done("Ralat: state tidak sepadan. Cuba lagi.");
        return reject(new Error("State tidak sepadan."));
      }
      if (params.get("error")) {
        done(`Dibatalkan: ${params.get("error")}`);
        return reject(new Error(`Google: ${params.get("error")}`));
      }
      done("Berjaya. Anda boleh tutup tab ini dan kembali ke terminal.");
      resolve(params.get("code")!);
    });
  });
  server.close();

  const { tokens } = await oauth.getToken({ code, codeVerifier });
  if (!tokens.refresh_token) throw new Error("Google tidak memulangkan refresh token. Jalankan semula skrip.");
  oauth.setCredentials(tokens);

  // Check the signed-in account can write to both folders.
  const drive = driveApi({ version: "v3", auth: oauth });
  const about = await drive.about.get({ fields: "user(emailAddress)" });
  console.log(`✓ Log masuk sebagai ${about.data.user?.emailAddress}`);
  for (const [label, name] of [
    ["Folder gambar", "GOOGLE_DRIVE_IMAGES_FOLDER_ID"],
    ["Folder borang", "GOOGLE_DRIVE_FORMS_FOLDER_ID"],
  ] as const) {
    const id = process.env[name];
    if (!id) continue;
    try {
      const f = await drive.files.get({ fileId: id, fields: "name,capabilities(canAddChildren)", supportsAllDrives: true });
      console.log(f.data.capabilities?.canAddChildren ? `✓ ${label} "${f.data.name}": boleh ditulis` : `✗ ${label} "${f.data.name}": akaun ini tiada akses tulis`);
    } catch {
      console.log(`✗ ${label}: tidak dijumpai untuk akaun ini`);
    }
  }

  if (process.argv.includes("--save")) {
    // Write the token into .env.local without showing it on screen.
    const path = ".env.local";
    const current = existsSync(path) ? readFileSync(path, "utf8") : "";
    const line = `GOOGLE_OAUTH_REFRESH_TOKEN=${tokens.refresh_token}`;
    const next = /^GOOGLE_OAUTH_REFRESH_TOKEN=.*$/m.test(current)
      ? current.replace(/^GOOGLE_OAUTH_REFRESH_TOKEN=.*$/m, line)
      : `${current.replace(/\n?$/, "\n")}${line}\n`;
    writeFileSync(path, next);
    console.log("\n✓ GOOGLE_OAUTH_REFRESH_TOKEN disimpan dalam .env.local (tidak dipaparkan). Rahsiakan fail ini.");
    return;
  }
  console.log("\nTambah baris ini ke .env.local (dan Environment Variables Vercel). Rahsiakan — ia memberi akses Drive akaun ini:\n");
  console.log(`GOOGLE_OAUTH_REFRESH_TOKEN=${tokens.refresh_token}\n`);
}

main().catch((e) => {
  console.error("✗", e.message ?? e);
  process.exit(1);
});
