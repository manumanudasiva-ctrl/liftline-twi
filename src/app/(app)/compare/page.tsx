import { redirect } from "next/navigation";

export default async function CompareRedirect({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  redirect(`/progress?tab=circle${m ? `&m=${encodeURIComponent(m)}` : ""}`);
}
