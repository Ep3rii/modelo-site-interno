import type { Post } from "../types/site";
import { PostCard } from "./PostCard";

interface NewsFeedProps {
  posts: Post[];
  loading: boolean;
  error: boolean;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  hasNewerPosts: boolean;
  hasOlderPosts: boolean;
  onSelectPost: (post: Post) => void;
  onShowNewerPosts: () => void;
  onShowOlderPosts: () => void;
  onRetry: () => void;
}

export function NewsFeed({
  posts,
  loading,
  error,
  currentPage,
  totalPages,
  pageSize,
  hasNewerPosts,
  hasOlderPosts,
  onSelectPost,
  onShowNewerPosts,
  onShowOlderPosts,
  onRetry,
}: NewsFeedProps) {
  const skeletons = Array.from({ length: pageSize }, (_, index) => ({
    id: `news-skeleton-${index + 1}`,
  }));

  return (
    <>
      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 xl:gap-3">
        {loading ? (
          skeletons.map((skeleton) => (
            <div
              key={skeleton.id}
              className="h-[360px] animate-pulse overflow-hidden rounded-lg bg-white shadow-sm dark:bg-zinc-800"
            >
              <div className="h-[208px] w-full bg-zinc-200 dark:bg-zinc-700" />
              <div className="space-y-3 p-4">
                <div className="h-4 w-1/2 rounded bg-zinc-200 dark:bg-zinc-700" />
                <div className="h-6 w-full rounded bg-zinc-200 dark:bg-zinc-700" />
              </div>
            </div>
          ))
        ) : error ? (
          <div
            className="col-span-full rounded-lg bg-white p-6 text-center text-slate-600 dark:bg-zinc-800 dark:text-zinc-200"
            role="alert"
          >
            <p>Não foi possível carregar as notícias. Tente novamente.</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 min-h-11 rounded bg-blue-800 px-4 py-2 font-medium text-white hover:bg-blue-900"
            >
              Tentar novamente
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div className="col-span-full rounded-lg bg-white p-6 text-center text-slate-600 dark:bg-zinc-800 dark:text-zinc-200">
            Nenhuma notícia disponível no momento.
          </div>
        ) : (
          posts
            .slice(0, pageSize)
            .map((post) => (
              <PostCard
                key={post.id || post.slug}
                post={post}
                onSelect={onSelectPost}
              />
            ))
        )}
      </div>
      {!loading && posts.length > 0 ? (
        <nav
          aria-label="Navegação das notícias"
          className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center sm:justify-center"
        >
          <span
            className="order-first col-span-2 text-center text-sm text-slate-700 dark:text-zinc-300 sm:order-none sm:col-span-1 sm:px-2"
            aria-live="polite"
          >
            Página {currentPage} de {totalPages}
          </span>
          <button
            type="button"
            onClick={onShowNewerPosts}
            disabled={!hasNewerPosts}
            className="min-h-11 w-full rounded bg-blue-800 px-3 py-2 text-sm font-medium text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50 sm:order-first sm:w-auto sm:px-4 sm:text-base"
          >
            <span aria-hidden="true">←</span>{" "}
            <span className="sm:hidden">Recentes</span>
            <span className="hidden sm:inline">Notícias mais recentes</span>
            <span className="sr-only sm:hidden"> notícias mais recentes</span>
          </button>
          <button
            type="button"
            onClick={onShowOlderPosts}
            disabled={!hasOlderPosts}
            className="min-h-11 w-full rounded bg-blue-800 px-3 py-2 text-sm font-medium text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-4 sm:text-base"
          >
            <span className="sm:hidden">Antigas</span>
            <span className="hidden sm:inline">Notícias mais antigas</span>
            <span className="sr-only sm:hidden"> notícias mais antigas</span>{" "}
            <span aria-hidden="true">→</span>
          </button>
        </nav>
      ) : null}
    </>
  );
}
