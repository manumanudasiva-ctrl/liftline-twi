import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import CommentComposer from "@/components/feed/CommentComposer";
import DeleteCommentButton from "@/components/feed/DeleteCommentButton";
import PostCard from "@/components/feed/PostCard";
import TagChip, { type CommentTag } from "@/components/feed/TagChip";
import type { FeedPost } from "@/components/feed/types";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/types/db";
import { signCheckinUrls, signPostUrls } from "@/lib/storage";

type Comment = Database["public"]["Tables"]["comments"]["Row"];

const validTags: CommentTag[] = ["form_tip", "encouragement", "nutrition_idea"];

export default async function PostPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tag?: string }> }) {
  const { id } = await params;
  const { tag: rawTag } = await searchParams;
  const selectedTag = validTags.includes(rawTag as CommentTag) ? rawTag as CommentTag : null;
  const supabase = await createClient();

  const { data: post, error: postError } = await supabase.from("posts").select("id, created_at").eq("id", id).maybeSingle();
  if (postError || !post) notFound();

  const before = new Date(new Date(post.created_at).getTime() + 1).toISOString();
  const { data: feedPosts } = await supabase.rpc("get_feed", { p_before: before, p_limit: 1, p_post_id: id });
  const feedPost = (feedPosts as FeedPost[] | null | undefined)?.find((item) => item.post_id === post.id);
  if (!feedPost) notFound();
  const checkinUrls = await signCheckinUrls(feedPost.checkin_photo_path ? [feedPost.checkin_photo_path] : []);
  const postUrls = await signPostUrls(feedPost.photo_path ? [feedPost.photo_path] : []);
  const { data: postAuthor } = await supabase.from("profiles").select("avatar_url").eq("id", feedPost.author_id).maybeSingle();

  const { data: commentRows, error: commentsError } = await supabase
    .from("comments")
    .select("id, post_id, author_id, tag, body, created_at")
    .eq("post_id", id)
    .order("created_at", { ascending: true });
  const comments = ((commentRows ?? []) as Comment[]).filter((comment) => !selectedTag || comment.tag === selectedTag);
  const authorIds = [...new Set(comments.map((comment) => comment.author_id))];
  const { data: authors } = authorIds.length
    ? await supabase.from("profiles").select("id, username, display_name").in("id", authorIds)
    : { data: [] };
  const authorsById = new Map((authors ?? []).map((author) => [author.id, author]));
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <section className="py-6">
      <Link className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-secondary hover:bg-surface hover:text-primary" href="/feed">
        <ArrowLeft size={16} aria-hidden="true" />
        Feed
      </Link>
      <div className="mt-4 space-y-4">
        <div className="flex items-center gap-2 px-1">
          <MessageCircle className="text-muted" size={16} aria-hidden="true" />
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Training post</p>
        </div>
        <PostCard post={feedPost} avatarUrl={postAuthor?.avatar_url} checkinUrl={feedPost.checkin_photo_path ? checkinUrls[feedPost.checkin_photo_path] : undefined} postPhotoUrl={feedPost.photo_path ? postUrls[feedPost.photo_path] : undefined} />
      </div>
      <CommentComposer postId={id} />

      <section className="mt-8" aria-labelledby="comments-heading">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Community notes</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-primary" id="comments-heading">Feedback</h2>
          </div>
          <span className="rounded-full border border-border bg-surface px-4 py-1 text-sm font-bold text-secondary">{comments.length}</span>
        </div>
        <nav className="mt-4 flex gap-2 overflow-x-auto pb-1" aria-label="Filter feedback">
          <TagFilterLink id={id} label="All" active={!selectedTag} />
          <TagFilterLink id={id} label="Form tips" tag="form_tip" active={selectedTag === "form_tip"} />
          <TagFilterLink id={id} label="Encouragement" tag="encouragement" active={selectedTag === "encouragement"} />
          <TagFilterLink id={id} label="Nutrition ideas" tag="nutrition_idea" active={selectedTag === "nutrition_idea"} />
        </nav>

        {commentsError ? <p className="mt-4 text-sm text-warning" role="alert">Could not load feedback.</p> : comments.length === 0 ? <p className="mt-6 text-sm text-muted">No feedback yet.</p> : (
          <ol className="mt-4 space-y-4">
            {comments.map((comment) => {
              const author = authorsById.get(comment.author_id);
              const canDelete = comment.author_id === user?.id || feedPost.author_id === user?.id;
              return (
                <li className="rounded-2xl border border-border bg-surface p-4" key={comment.id}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium text-primary">{author?.display_name ?? "LiftLine member"}</p>
                      {author?.username && <p className="text-xs text-muted">@{author.username}</p>}
                    </div>
                    <TagChip tag={comment.tag} />
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm text-secondary">{comment.body}</p>
                  {canDelete && <div className="mt-4 flex justify-end"><DeleteCommentButton commentId={comment.id} postId={id} /></div>}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </section>
  );
}

function TagFilterLink({ id, label, tag, active }: { id: string; label: string; tag?: CommentTag; active: boolean }) {
  const href = tag ? `/p/${id}?tag=${tag}` : `/p/${id}`;
  return <Link className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full border px-4 py-2 text-xs font-bold transition ${active ? "border-accent bg-accent text-bg" : "border-border text-secondary hover:border-border hover:text-primary"}`} href={href}>{label}</Link>;
}
