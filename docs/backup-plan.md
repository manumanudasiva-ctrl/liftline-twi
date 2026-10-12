# LiftLine backup plan

1. Record every segment separately on Wednesday evening so any segment can be swapped on Thursday.
2. If AI fails on Thursday, use the Wednesday-recorded insights segment. The fallback card still renders, and the video says so honestly.
3. If Vercel or Supabase has an incident, run `npm run dev` locally against the same database and record a 390px Chrome DevTools mobile viewport.
4. If data gets messy during takes, run `npm run seed -- --yes` to reset the demo accounts, then reseed before the final take.
5. If camera upload is flaky on a device, use `/checkin` with a gallery photo. The wording stays **Same-day check-in** because the input permits gallery photos.
