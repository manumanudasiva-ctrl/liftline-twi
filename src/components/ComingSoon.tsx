type ComingSoonProps = {
  title: string;
  eyebrow?: string;
};

export default function ComingSoon({ title, eyebrow = "Layer 1" }: ComingSoonProps) {
  return (
    <section className="flex min-h-[60vh] flex-col justify-center py-10">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">{eyebrow}</p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-primary">{title}</h1>
      <p className="mt-4 text-secondary">Coming soon.</p>
    </section>
  );
}
