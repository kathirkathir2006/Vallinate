# BUILD_STATUS — Vallinate | KitchenIQ Command Centre

Updated: 2026-12-07 (Europe/London)

## Completed

- [x] Next.js App Router + TypeScript + Tailwind + shadcn foundation
- [x] Neo-tech design system (midnight / teal / matte, Inter + Manrope + Space Grotesk)
- [x] Collapsible sidebar with all 12 navigation destinations
- [x] Supabase server client using `SUPABASE_URL` + `SUPABASE_PUBLISHABLE_KEY`
- [x] Auth: signup, login, password recovery, session middleware, sign-out
- [x] Roles + permission helpers (owner → viewer)
- [x] SQL migrations (extensions, schema, RLS, storage, seed, enhancements, bootstrap owner)
- [x] Dashboard (real queries; empty/claim states)
- [x] Project Memory CRUD + search/filter
- [x] AI Research Assistant (RAG + rate limit + source citations)
- [x] Prompt Studio (create, version, compare, export, generate-from-memory)
- [x] Research Library upload (PDF/DOCX/TXT/CSV/XLSX) + chunk/embed pipeline
- [x] Architecture repository + Mermaid rendering
- [x] Decision register + approved→superseded guard (DB trigger)
- [x] Experiments tracker
- [x] Tasks & milestones
- [x] Document generation (MD/DOCX/PDF)
- [x] Team invitations, role assignment, deactivation, audit log view
- [x] Settings + first-owner bootstrap RPC
- [x] CSRF Sec-Fetch-Site checks on mutating APIs
- [x] Unit tests: permissions + CSRF
- [x] Production build (`npm run build`) succeeds
- [x] Secret names bound for publish: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, OPENAI_API_KEY (no service-role key)

## Pending / blocked (manual authorisation)

- [ ] User must add secret values in the secure secrets form (this VM cannot receive them)
- [ ] Apply SQL migrations to Supabase project `ocotuppqmlxicgnuhekw`
- [ ] Configure Supabase Auth redirect URLs for the production / published app domain
- [ ] Connect/redeploy existing Vercel project `vallinate-internal` to this git remote (requires Vercel dashboard access)
- [ ] Live auth + RLS verification against the real Supabase project after migrations + secrets

## Tested

- [x] `npm run typecheck` — pass
- [x] `npm test` — 7/7 pass
- [x] `npm run build` — pass
- [ ] Live Supabase auth/RLS — blocked until secrets + migrations applied
- [ ] Live OpenAI assistant — blocked until `OPENAI_API_KEY` bound
- [ ] Vercel production URL verification — blocked until deploy credentials / dashboard auth

## Known limitations

- PDF text extraction uses optional `pdf-parse`; without it, PDF metadata is stored and body notes that extraction needs a parser
- Streaming chat UI is request/response JSON (not SSE) in this slice; conversation history is persisted
- Without env secrets the app serves `/setup` and auth forms with clear configuration messaging (no fake login)

## Security review fixes (2026-12-08)
- Invite-only signup; removed owner claim bootstrap from UI/API
- Auth callback redirect allowlisted
- Decision approval role checks server-side
- external_url http(s) validation
- Migration 008 revokes claim_organisation_owner
