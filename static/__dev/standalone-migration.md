# INSTA AS — Standalone Migration Plan

Status: preparation only. The current Floot app remains the working source and must stay published until the independent build is verified.

## Current runtime dependencies found
- Floot-managed project runtime and endpoint routing.
- Floot PostgreSQL connection via `FLOOT_DATABASE_URL` in `helpers/db.tsx`.
- Floot OAuth authorization, token, and user-info endpoints in `helpers/FlootOAuthProvider.tsx`.
- Floot-generated configuration in `helpers/_publicConfigs.tsx`.
- Frontend dependencies are listed in `static/__dev/dependencies.json`; this is not yet a standalone `package.json`.

## Target standalone architecture
- Frontend: React 19 + TypeScript + Vite, with an explicit HTML entry point and build scripts.
- Backend: Supabase project `lbnprwqtfimzurfhmkir`; use the deployed `account-auth` Edge Function for username/password sessions.
- Google sign-in: preserve Google login. Before leaving Floot OAuth, configure Google as a Supabase Auth provider and verify redirect URLs, Android deep links, and callback handling. Do not remove the Google button or provider.
- Data: migrate all app endpoints away from Floot endpoint/runtime assumptions and connect them to Supabase Edge Functions or authenticated Supabase APIs.
- Media: configure Supabase Storage buckets, access rules, and upload limits before moving posts/stories/drafts.
- Mobile: add Capacitor Android only after the web app builds independently; configure package ID, app icon, splash screen, and deep links.

## Required environment variables
- `VITE_SUPABASE_URL` — public Supabase project URL.
- `VITE_SUPABASE_ANON_KEY` — public client key only; never put service-role/secret keys in frontend variables.
- Supabase Edge Function secrets remain server-side and must never be copied into the app bundle.
- Any remaining OAuth client secrets must stay in server-side secret storage.

## Blocking work before a standalone build
1. Replace Floot DB access (`FLOOT_DATABASE_URL`) and generated database assumptions.
2. Replace Floot OAuth endpoints with a verified Google/Supabase OAuth flow while keeping Google login enabled.
3. Replace Floot-specific endpoint routing and realtime services.
4. Complete and test all Supabase data APIs, authorization checks, and storage policies.
5. Add `package.json`, Vite/TypeScript configuration, HTML entry, and reproducible build scripts in the independent repository.
6. Run install, typecheck, production build, and browser/mobile smoke tests.
7. Only then create the Android APK.

## Safety / migration rules
- Do not delete, unpublish, or overwrite the live Floot app during migration.
- Do not claim existing Floot database rows or media have been migrated; that has not been verified.
- Never expose Supabase service-role or secret keys in frontend code.
- Preserve the INSTA AS branding and both login methods: Google and numeric username/password.
   40
