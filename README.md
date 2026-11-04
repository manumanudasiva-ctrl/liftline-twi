# LiftLine

Progress, not likes. TWI social fitness demo.

## Demo seed

The seed is intended only for a local or disposable Supabase project. Never run it against a hosted or production project.

Before running it, Manuel must apply the repository migrations to the target project. The seed expects these environment variable names in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SEED_PASSWORD`

Then run:

```sh
npm run seed -- --yes
```

The seed creates or updates only the six exact `@demo.liftline.test` accounts declared in `scripts/seed.mts`. Re-running it reuses a stored demo anchor date, stable row IDs, conflict upserts, and deterministic storage paths, so the demo records and check-in objects are updated instead of multiplied.
