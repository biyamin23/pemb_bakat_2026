@AGENTS.md

# Pembangunan Bakat MRSM

Full plan: [EXECUTION_PLAN_MRSM.md](EXECUTION_PLAN_MRSM.md). Run one phase per session, test at 390x844, then commit and push.

## Working guidelines

1. **Ask before assuming.** If a requirement, edge case or design choice is unclear, ask. Don't guess.
2. **Keep it minimal.** Smallest change that solves the problem; no unrequested abstractions, dependencies or features.
3. **Stay in scope.** Only touch what the current phase needs. Mention unrelated issues instead of fixing them silently.
4. **Plan before code.** For anything beyond a small fix, agree on a short plan first.
5. **Verify before stopping.** Run `npm run build` and check the UI in a browser at mobile width. Report what was and wasn't verified.

## Project facts

- **GitHub:** https://github.com/biyamin23/pemb_bakat_2026
- **GOOGLE_SHEET_ID:** `1aBxkXmmxFymEtFjXRCfPzdU6k-f8O91wGZsxhYwdDyQ`
- **GOOGLE_DRIVE_IMAGES_FOLDER_ID:** `1dzrQzn5gIYRysdAhRQqHDUc1oNlg45Om` (report photos)
- **GOOGLE_DRIVE_FORMS_FOLDER_ID:** `1TVbDyOQCAab931NjOdxn3Co3w_HQM9XO` (PDF forms)
- **Stack:** Next.js (App Router), TypeScript, Tailwind CSS, lucide-react, Vercel
- **Data:** Google Sheets (13 tabs) + Google Drive via a server-side Service Account. The Sheet and both folders must be shared as Editor with the Service Account email. Keys never reach the client bundle.
- **UI:** Soft Claymorphism, mobile-first (375–430px first), WCAG AA contrast, touch targets ≥ 44x44px, bottom nav on mobile, sidebar on desktop.
- **Auth:** login with No Gaji only; HTTP-only session cookie, input normalisation, rate limiting on login, every login written to `Audit_Logs`.

## 12 roles (multi-role supported)

`SUPER_ADMIN`, `ADMIN`, `TPPB`, `KETUA_PENYELARAS`, `PENYELARAS_BB`, `PENYELARAS_KP`, `PENYELARAS_SP`, `PENYELARAS_SKP`, `PENASIHAT_BB`, `PENASIHAT_KP`, `PENASIHAT_SP`, `PENASIHAT_SKP`. See plan Section 1 for each role's duties.

## Rules

- **Report status flow:** `DRAF` → `DIHANTAR` (Penasihat) → `DISEMAK` (Penyelaras of that category) → `DISAHKAN` (Ketua Penyelaras **or** TPPB). Any reviewer can return it as `PERLU_PEMBETULAN` with a comment.
- **Rancangan Tahunan gate:** a unit's Rancangan Tahunan must be approved before its first Laporan Pertemuan can be submitted.
- **Repository pattern (required):** all data access goes through `src/lib/repositories/`. Phases 0–5 use `mockRepository.ts`; Phase 6 swaps in `sheetsRepository.ts` via `DATA_PROVIDER` without changing UI components.
