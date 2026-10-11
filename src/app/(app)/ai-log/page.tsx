import { createClient } from "@/lib/supabase/server";
import { formatMadridDateTime } from "@/lib/dates";

export default async function AiLogPage() {
  const supabase = await createClient();
  const { data: runs } = await supabase.from("ai_runs").select("id, feature, provider, model, prompt, input, output, status, error, latency_ms, created_at").order("created_at", { ascending: false });
  return (
    <section className="py-5">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-lime-400">AI log</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100">Every AI call this app makes on your behalf.</h1>
      <div className="mt-6 space-y-3">
        {(runs ?? []).map((run) => <details className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4" key={run.id}><summary className="cursor-pointer list-none text-sm text-zinc-200"><span className="font-semibold">{run.feature}</span><span className="text-zinc-500"> · {run.model} · {run.status} · {run.latency_ms ?? 0} ms</span><time className="mt-1 block text-xs text-zinc-500" dateTime={run.created_at}>{formatMadridDateTime(run.created_at)} Madrid</time></summary><div className="mt-4 space-y-3 text-xs text-zinc-400"><p>Provider: {run.provider}</p>{run.error && <p className="text-amber-300">Error: {run.error}</p>}<div><p className="mb-1 text-zinc-300">Prompt</p><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-zinc-950 p-3">{run.prompt}</pre></div><div><p className="mb-1 text-zinc-300">Output</p><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-zinc-950 p-3">{run.output ?? "No AI output; a fallback or validation response was used."}</pre></div></div></details>)}
        {(!runs || runs.length === 0) && <p className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-400">No AI attempts have been logged yet.</p>}
      </div>
    </section>
  );
}
