# LiftLine

Progress, not likes. TWI social fitness demo.

## Demo seed

Only run the seed against the LiftLine demo project (`bbbmzhnlilyniyrgtwht`) or a local project. It only touches the six `@demo.liftline.test` accounts and resets their passwords to `SEED_PASSWORD`.

Before running it, Manuel must apply the repository migrations to the target project. The seed expects these environment variable names in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SEED_PASSWORD`

Then run:

```sh
npm run seed -- --yes
```

The seed requires the six exact email/username pairs declared in `scripts/seed.mts` to exist before it writes anything. Without `--yes`, it prints the target and planned scope, then exits without connecting to Supabase. Re-running it reuses a stored demo start date, stable row IDs, guarded cleanup, conflict upserts, and deterministic storage paths, so the demo records and check-in objects are updated instead of multiplied.
