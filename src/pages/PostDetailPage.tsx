import { useEffect, useState } from "react";

import { type LightboxMedia, MediaLightbox } from "../components/MediaLightbox";
import { fetchWordPressPostBySlug } from "../services/wordpress";
import type { Post } from "../types/site";

interface PostDetailPageProps {
  post: Post;
  onBack: () => void;
}

export function PostDetailPage({ post, onBack }: PostDetailPageProps) {
  const [article, setArticle] = useState<Post>(post);
  const [loading, setLoading] = useState(!post.content);
  const [error, setError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [lightbox, setLightbox] = useState<LightboxMedia | null>(null);

  const openMedia = (target: EventTarget) => {
    const element = target as HTMLElement;
    const image = element.closest<HTMLImageElement>("img[data-zoomable]");
    if (image) {
      setLightbox({
        kind: "image",
        src: image.currentSrc || image.src,
        alt: image.alt,
      });
      return;
    }
    const zoomButton = element.closest("button[data-zoom-video]");
    const video = zoomButton?.parentElement?.querySelector("video");
    if (video) {
      video.pause();
      setLightbox({
        kind: "video",
        src: video.currentSrc || video.src,
        poster: video.poster,
      });
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: retryCount only triggers a new request.
  useEffect(() => {
    let ignore = false;
    setArticle(post);
    setLoading(!post.content);
    setError(false);

    const loadArticle = async () => {
      if (post.content) {
        setArticle(post);
        setLoading(false);
        return;
      }

      try {
        const fullArticle = await fetchWordPressPostBySlug(post.slug);
        if (!ignore) {
          if (fullArticle) {
            setArticle(fullArticle);
          } else {
            setError(true);
          }
        }
      } catch (error) {
        console.error("Failed to load WordPress post:", error);
        if (!ignore) {
          setError(true);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadArticle();

    return () => {
      ignore = true;
    };
  }, [post, retryCount]);

  return (
    <section className="overflow-hidden rounded-lg bg-white shadow-sm dark:bg-zinc-800">
      <div className="border-b border-slate-200 p-4 dark:border-zinc-700">
        <button
          type="button"
          onClick={onBack}
          className="rounded bg-blue-800 px-3 py-2 text-sm font-medium text-white hover:bg-blue-900"
        >
          ← Voltar para notícias
        </button>
      </div>

      {loading ? (
        <div className="space-y-4 p-6">
          <div className="h-6 w-1/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
          <div className="h-10 w-2/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
          <div className="h-4 w-full animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
          <div className="h-4 w-full animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
        </div>
      ) : error ? (
        <div
          className="p-6 text-center text-slate-600 dark:text-zinc-200"
          role="alert"
        >
          <p>Não foi possível carregar o conteúdo desta notícia.</p>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="mt-3 min-h-11 rounded bg-blue-800 px-4 py-2 font-medium text-white hover:bg-blue-900"
          >
            Tentar novamente
          </button>
        </div>
      ) : (
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          <div className="mx-auto mb-6 flex max-w-[72ch] flex-col gap-3">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-slate-600 dark:text-zinc-300">
              {article.date}
            </p>
            <h1 className="wrap-break-word text-2xl font-bold text-slate-900 dark:text-zinc-50 sm:text-3xl lg:text-4xl">
              {article.title}
            </h1>
          </div>

          <article
            className="wordpress-article text-left text-base leading-8 text-slate-700 dark:text-zinc-200 md:text-lg"
            onClick={(event) => openMedia(event.target)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                if (
                  (event.target as HTMLElement).matches("img[data-zoomable]")
                ) {
                  event.preventDefault();
                  openMedia(event.target);
                }
              }
            }}
            // biome-ignore lint/security/noDangerouslySetInnerHtml: WordPress article HTML is sanitized by the service.
            dangerouslySetInnerHTML={{
              __html: article.content ?? "<p>Conteúdo indisponível.</p>",
            }}
          />

          <div className="mx-auto mt-8 max-w-[72ch] border-t border-slate-200 pt-4 dark:border-zinc-700">
            <button
              type="button"
              onClick={onBack}
              className="rounded bg-blue-800 px-3 py-2 text-sm font-medium text-white hover:bg-blue-900"
            >
              ← Voltar para notícias
            </button>
          </div>
        </div>
      )}
      {lightbox ? (
        <MediaLightbox media={lightbox} onClose={() => setLightbox(null)} />
      ) : null}
    </section>
  );
}
