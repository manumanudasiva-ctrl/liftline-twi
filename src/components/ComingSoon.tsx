type ComingSoonProps = {
  title: string;
  eyebrow?: string;
};

export default function ComingSoon({ title, eyebrow = "Layer 1" }: ComingSoonProps) {
  return (
    <section className="flex min-h-[60vh] flex-col justify-center py-10">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-lime-400">{eyebrow}</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-100">{title}</h1>
      <p className="mt-3 text-zinc-400">Coming soon.</p>
    </section>
  );
}
