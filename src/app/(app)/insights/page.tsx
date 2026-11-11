import { redirect } from "next/navigation";

export default async function InsightsRedirect({ searchParams }: { searchParams: Promise<{ category?: string | string[] }> }) {
  const params = await searchParams;
  const category = Array.isArray(params.category) ? params.category[0] : params.category;
  redirect(`/progress?tab=insights${category ? `&category=${encodeURIComponent(category)}` : ""}`);
}
