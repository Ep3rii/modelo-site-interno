import { APP_BASE_URL } from "../config/site";
import type { Post } from "../types/site";

interface PostCardProps {
  post: Post;
  onSelect: (post: Post) => void;
}

export function PostCard({ post, onSelect }: PostCardProps) {
  return (
    <a
      href={`${APP_BASE_URL}?post=${encodeURIComponent(post.slug)}`}
      onClick={(event) => {
        // Keep native behavior for new tab/window clicks.
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        onSelect(post);
      }}
      className="flex h-[360px] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition-transform duration-200 hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:border-zinc-700 dark:bg-zinc-800 dark:shadow-none"
    >
      <img
        className="h-[clamp(11rem,24vw,13rem)] w-full shrink-0 object-cover"
        src={post.imageUrl}
        alt={post.title}
        loading="lazy"
        decoding="async"
      />

      <div className="flex min-h-0 flex-1 flex-col p-4">
        <p className="mb-2 shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-slate-700 dark:text-zinc-100">
          {post.date}
        </p>
        <span className="post-card-title text-lg font-semibold leading-snug text-slate-900 transition-colors hover:text-blue-800 dark:text-zinc-100 dark:hover:text-blue-300">
          {post.title}
        </span>
      </div>
    </a>
  );
}
