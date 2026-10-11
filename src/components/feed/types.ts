import type { Database } from "@/lib/types/db";

export type FeedPost = Database["public"]["Functions"]["get_feed"]["Returns"][number];
