# Vallinate | KitchenIQ Command Centre

Closed, invitation-only operating system for Vallinate’s KitchenIQ programme.

**Access model:** Auth users are created by the owner in the Supabase dashboard. Public self-service signup is disabled (`enable_signup = false`). After the first owner signs in, **Initialise workspace** (or automatic bootstrap) creates the Vallinate organisation and KitchenIQ project idempotently. Further members join by invitation only.

## Stack

- Next.js App Router + TypeScript + Tailwind + shadcn/ui
- Supabase Auth, Postgres, Storage, RLS
- OpenAI (server-side only) for assistant, embeddings and document generation
- Vercel hosting (`vallinate-internal`)

## Environment variables

Preserve these exact names (Vercel Production + Preview):

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `OPENAI_API_KEY`

Optional: `APP_URL`

Never commit secrets. No service-role key is required by the app. Use the publishable key for client and server Supabase access; keep OpenAI server-only.

## Local development

```bash
npm install
npm run dev
```

App listens on `http://127.0.0.1:3847`.

## Database (Supabase `ocotuppqmlxicgnuhekw`)

**Recommended one-shot apply:** paste `supabase/APPLY_IN_SQL_EDITOR.sql` into the Supabase SQL editor (includes schema, RLS, seed, lock-down, and `ensure_owner_workspace`).

Or apply migrations in order:

1. `20241207000001_extensions.sql`
2. `20241207000002_schema.sql`
3. `20241207000003_rls.sql`
4. `20241207000004_storage.sql`
5. `20241207000005_seed_kitcheniq.sql`
6. `20241207000006_schema_enhancements.sql`
7. `20241207000007_bootstrap_owner.sql`
8. `20241207000008_lock_down_bootstrap.sql`
9. `20241207000009_decision_approval_rls.sql`
10. `20241208000010_ensure_owner_workspace.sql` — idempotent Vallinate + KitchenIQ owner bootstrap

Also disable **Allow new users to sign up** in Supabase Auth settings.

### First-time owner flow

1. Create Auth users in Supabase (dashboard).
2. Sign in to the app.
3. If the org has zero members, the app calls `ensure_owner_workspace` (auto on load / via **Initialise Vallinate / KitchenIQ workspace**).
4. You become owner/super-admin of Vallinate + KitchenIQ; modules use live project records.
5. Invite additional members from **Team**.

Refreshing or logging in again never duplicates the organisation or KitchenIQ project.

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run typecheck` — TypeScript
- `npm run lint` — ESLint
- `npm test` — unit tests

## Vercel

Project: `vallinate-internal` (team `kathirkathir2006-6830s-projects`). Connect GitHub `kathirkathir2006/Vallinate`, production branch `main`, and the three env vars above. Deploy with `vercel --prod` (or Git push) using a token with access to that project.

## Modules

Dashboard, AI Research Assistant, Project Memory, Research Library, Prompt Studio, Architecture, Decision Register, Experiments, Tasks & Milestones, Document Generation, Team, Settings.
