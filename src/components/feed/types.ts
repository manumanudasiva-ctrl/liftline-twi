import type { Database } from "@/lib/types/db";
import type { CommenterProfile } from "@/lib/feed-comments";

export type FeedPost = Database["public"]["Functions"]["get_feed"]["Returns"][number];
export type FeedCommenters = Record<string, CommenterProfile[]>;
export type FeedAvatars = Record<string, string | null>;
