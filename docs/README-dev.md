# LiftLine development

Layer 0 uses Next.js 15, TypeScript, Tailwind, and Supabase. Use Node.js and npm.

## Local setup

1. Copy `.env.example` to `.env.local` and fill in the Supabase URL, publishable key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`), and secret service-role key (`SUPABASE_SERVICE_ROLE_KEY`). Keep `.env.local` uncommitted.
2. Install dependencies with `npm ci`.
3. Start Next.js with `npm run dev`.

The application computes Madrid-local dates at the application layer. Do not rely on the database defaults for dates sent by later layers.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Supabase migrations and types

After `npx supabase login` and `npx supabase link --project-ref <ref>`, apply migrations with:

```bash
npx supabase db push
npm run db:types
```

Do not run commands against the remote database unless the operator explicitly performs that setup step. The migration hardens function grants without changing the RPC semantics.

## RLS smoke test

Create two users in Supabase Auth so the trigger creates their profiles. Insert one `lift_log` for user A with a service-role SQL session, replace `<A_ID>` and `<B_ID>` in `supabase/tests/rls_smoke.sql`, then run that file in a SQL session with service-role privileges. It opens a transaction, impersonates user B as `authenticated`, checks that A's raw lift logs and progress series are invisible, and rolls back.

The anonymous REST check is:

```bash
curl "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/profiles?select=*" \
  -H "apikey: $NEXT_PUBLIC_SUPABASE_ANON_KEY"
```

Expected result is `[]` or a permission error.
