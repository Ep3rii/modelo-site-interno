import { useEffect, useRef, useState } from "react";

import { POSTS_REFRESH_INTERVAL_MS } from "../config/site";
import { fetchWordPressPosts } from "../services/wordpress";
import type { Post } from "../types/site";

export function samePosts(current: Post[], next: Post[]): boolean {
  return (
    current.length === next.length &&
    current.every((post, index) => {
      const other = next[index];
      return (
        post.id === other.id &&
        post.slug === other.slug &&
        post.title === other.title &&
        post.publishedAt === other.publishedAt &&
        post.imageUrl === other.imageUrl &&
        post.content === other.content &&
        post.excerpt === other.excerpt
      );
    })
  );
}

// pageSize is null until the layout is measured, so no request is sent early.
export function useWordPressPosts(pageSize: number | null) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [previousPageSize, setPreviousPageSize] = useState(pageSize);
  const postsRef = useRef<Post[]>([]);

  // Keeps the same first post visible when the page size changes.
  if (previousPageSize !== pageSize) {
    setPreviousPageSize(pageSize);
    if (previousPageSize !== null && pageSize !== null) {
      setCurrentPage(
        Math.floor(((currentPage - 1) * previousPageSize) / pageSize) + 1,
      );
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: retryCount only triggers a new request.
  useEffect(() => {
    if (pageSize === null) {
      return;
    }

    let ignore = false;
    let requestInProgress = false;

    const loadPosts = async (backgroundRefresh = false) => {
      if (requestInProgress) {
        return;
      }
      requestInProgress = true;

      if (!backgroundRefresh) {
        setLoading(true);
        setError(false);
      }

      try {
        const result = await fetchWordPressPosts(currentPage, pageSize);
        if (!ignore) {
          // Skips the state update (and re-render) when nothing changed.
          if (!samePosts(postsRef.current, result.posts)) {
            postsRef.current = result.posts;
            setPosts(result.posts);
          }
          setTotalPages(result.totalPages);
          setError(false);
        }
      } catch (error) {
        console.error("Failed to load WordPress posts:", error);
        if (!ignore && !backgroundRefresh) {
          setError(true);
        }
      } finally {
        if (!ignore) {
          if (!backgroundRefresh) {
            setLoading(false);
          }
        }
        requestInProgress = false;
      }
    };

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void loadPosts(true);
      }
    };

    void loadPosts();
    const refreshInterval = window.setInterval(
      refreshWhenVisible,
      POSTS_REFRESH_INTERVAL_MS,
    );
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      ignore = true;
      window.clearInterval(refreshInterval);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [currentPage, pageSize, retryCount]);

  return {
    posts,
    loading,
    error,
    currentPage,
    totalPages,
    hasNewerPosts: currentPage > 1,
    hasOlderPosts: currentPage < totalPages,
    showFirstPage: () => setCurrentPage(1),
    showPage: (page: number) => setCurrentPage(Math.max(1, page)),
    showNewerPosts: () => setCurrentPage((page) => Math.max(1, page - 1)),
    showOlderPosts: () =>
      setCurrentPage((page) => Math.min(totalPages, page + 1)),
    retry: () => setRetryCount((count) => count + 1),
  };
}
