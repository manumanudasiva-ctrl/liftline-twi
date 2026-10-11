# LiftLine AI disclosure

LiftLine uses AI only for the weekly progress card on `/insights`.

- Provider and model: the server-only `AI_PROVIDER` and `AI_MODEL` environment variables select the provider and model. The planned provider is OpenAI. If `AI_API_KEY` is missing or the provider fails, LiftLine uses a deterministic rule-based card instead.
- Data sent: aggregated statistics from the signed-in user's last 14 days of lift logs, bodyweight logs, check-in count, and saved goal settings. LiftLine does not send photos, names, email addresses, or other users' data to the provider.
- Disclosure log: every authenticated generation attempt is recorded in `ai_runs` with the feature, provider, model, prompt, input summary, output or fallback output, status, error, latency, and timestamps. The signed-in user can read their own entries at `/ai-log`; the service-role client is used only for server-side inserts.
- Fallback: missing configuration, provider errors, or invalid provider output produce five rule-based bullets and the label `Basic summary (AI unavailable)`.
- Disclaimer: `I understand this is advisory, not medical advice`.

The weekly card is informational. It does not diagnose injuries or medical conditions and does not provide calorie or drug advice.
