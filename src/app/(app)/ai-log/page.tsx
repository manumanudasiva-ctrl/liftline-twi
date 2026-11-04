import { createClient } from "@/lib/supabase/server";
import { formatMadridDateTime } from "@/lib/dates";

export default async function AiLogPage() {
  const supabase = await createClient();
  const { data: runs } = await supabase.from("ai_runs").select("id, feature, provider, model, prompt, input, output, status, error, latency_ms, created_at").order("created_at", { ascending: false });
  return (
    <section className="py-6">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">AI log</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-primary">Every AI call this app makes on your behalf.</h1>
      <div className="mt-6 space-y-4">
        {(runs ?? []).map((run) => <details className="rounded-2xl border border-border bg-surface p-4" key={run.id}><summary className="cursor-pointer list-none text-sm text-primary"><span className="font-semibold">{run.feature}</span><span className="text-muted"> · {run.model} · {run.status} · {run.latency_ms ?? 0} ms</span><time className="mt-1 block text-xs text-muted" dateTime={run.created_at}>{formatMadridDateTime(run.created_at)} Madrid</time></summary><div className="mt-4 space-y-4 text-xs text-secondary"><p>Provider: {run.provider}</p>{run.error && <p className="text-warning">Error: {run.error}</p>}<div><p className="mb-1 text-secondary">Prompt</p><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-bg p-4">{run.prompt}</pre></div><div><p className="mb-1 text-secondary">Output</p><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-bg p-4">{run.output ?? "No AI output; a fallback or validation response was used."}</pre></div></div></details>)}
        {(!runs || runs.length === 0) && <p className="rounded-2xl border border-border bg-surface p-4 text-sm text-secondary">No AI attempts have been logged yet.</p>}
      </div>
    </section>
  );
}
