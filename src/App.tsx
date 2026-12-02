import { useEffect, useRef, useState } from "react";

import { FooterSection } from "./components/FooterSection";
import { NewsFeed } from "./components/NewsFeed";
import { PortalSidebar } from "./components/PortalSidebar";
import { TopNavigation } from "./components/TopNavigation";
import { APP_BASE_URL, NEWS_POSTS_PER_PAGE, SITE_NAME } from "./config/site";
import { linksDirectoryCategories } from "./data/linksDirectory";
import {
  contactInfo,
  footerGroups,
  linksPageNavigation,
  navigationLabels,
  quickLinks,
} from "./data/siteContent";
import { useFeedPageSize } from "./hooks/useFeedPageSize";
import { useWordPressPosts } from "./hooks/useWordPressPosts";
import { LinksDirectoryPage } from "./pages/LinksDirectoryPage";
import { PostDetailPage } from "./pages/PostDetailPage";
import { fetchWordPressPostBySlug } from "./services/wordpress";
import type { LinksCategory, Post } from "./types/site";

type PortalHistoryState =
  | { view: "news"; page?: number }
  | { view: "links" }
  | { view: "post"; post: Omit<Post, "content" | "excerpt"> };

const readLinksCategory = (): LinksCategory | null => {
  const category = new URLSearchParams(window.location.search).get("links");
  return (
    linksDirectoryCategories.find((item) => item.id === category)?.id ?? null
  );
};

const readPostSlug = (): string | null =>
  new URLSearchParams(window.location.search).get("post");

export function App() {
  const asideRef = useRef<HTMLElement>(null);
  const pageSize = useFeedPageSize(asideRef);
  const {
    posts,
    loading,
    error,
    currentPage,
    totalPages,
    hasNewerPosts,
    hasOlderPosts,
    showFirstPage,
    showPage,
    showNewerPosts,
    showOlderPosts,
    retry,
  } = useWordPressPosts(pageSize);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [pendingSlug, setPendingSlug] = useState<string | null>(readPostSlug);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeLinksCategory, setActiveLinksCategory] =
    useState<LinksCategory | null>(readLinksCategory);
  // True only when the article was opened from the feed in this session.
  const openedFromFeed = useRef(false);

  const linksTitle = linksDirectoryCategories.find(
    (item) => item.id === activeLinksCategory,
  )?.label;
  const pageTitle = selectedPost?.title ?? linksTitle;
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} | ${SITE_NAME}` : SITE_NAME;
  }, [pageTitle]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: showPage is stable in practice and the listener must register once.
  useEffect(() => {
    const initialSlug = readPostSlug();
    if (initialSlug) {
      // Direct link (or reload): load the article by its slug.
      fetchWordPressPostBySlug(initialSlug)
        .then((post) => {
          if (post) {
            setSelectedPost(post);
          } else {
            window.history.replaceState({ view: "news" }, "", APP_BASE_URL);
          }
        })
        .catch(() =>
          window.history.replaceState({ view: "news" }, "", APP_BASE_URL),
        )
        .finally(() => setPendingSlug(null));
    }

    const syncNavigation = (event: PopStateEvent) => {
      const state = event.state as PortalHistoryState | null;
      setActiveLinksCategory(readLinksCategory());
      setSelectedPost(state?.view === "post" ? state.post : null);
      if (state?.view === "news" && state.page) {
        showPage(state.page);
      }
      setIsMenuOpen(false);
    };
    window.addEventListener("popstate", syncNavigation);
    return () => window.removeEventListener("popstate", syncNavigation);
  }, []);

  const navigateToLinks = (category: LinksCategory) => {
    window.history.pushState(
      { view: "links" } satisfies PortalHistoryState,
      "",
      `${APP_BASE_URL}?links=${category}`,
    );
    setActiveLinksCategory(category);
    setSelectedPost(null);
    setIsMenuOpen(false);
  };

  const returnToNews = () => {
    window.history.pushState(
      { view: "news" } satisfies PortalHistoryState,
      "",
      APP_BASE_URL,
    );
    setActiveLinksCategory(null);
    setSelectedPost(null);
    setIsMenuOpen(false);
    showFirstPage();
    window.scrollTo({ top: 0 });
  };

  const goHome = () => window.location.replace(APP_BASE_URL);

  const backFromPost = () => {
    if (openedFromFeed.current) {
      window.history.back();
      return;
    }
    // Opened through a direct link: there is no feed entry to go back to.
    returnToNews();
  };

  const selectPost = (post: Post) => {
    const historyPost: Omit<Post, "content" | "excerpt"> = {
      id: post.id,
      slug: post.slug,
      title: post.title,
      date: post.date,
      publishedAt: post.publishedAt,
      imageUrl: post.imageUrl,
      link: post.link,
    };
    // Record the feed page on the current entry so "back" restores it.
    window.history.replaceState(
      { view: "news", page: currentPage } satisfies PortalHistoryState,
      "",
      window.location.href,
    );
    window.history.pushState(
      { view: "post", post: historyPost } satisfies PortalHistoryState,
      "",
      `${APP_BASE_URL}?post=${encodeURIComponent(post.slug)}`,
    );
    openedFromFeed.current = true;
    setSelectedPost(post);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-zinc-950 dark:text-zinc-50">
      <TopNavigation
        links={quickLinks}
        pageLinks={linksPageNavigation}
        labels={navigationLabels}
        mobileOpen={isMenuOpen}
        onToggleMenu={() => setIsMenuOpen((state) => !state)}
        onSelectLinks={navigateToLinks}
        activeCategory={activeLinksCategory}
      />

      <div className="w-full">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6 xl:px-0">
          <main className="grid w-full min-w-0 grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0 lg:col-span-1">
              {activeLinksCategory ? (
                <LinksDirectoryPage
                  category={activeLinksCategory}
                  onSelectCategory={navigateToLinks}
                  onBack={returnToNews}
                />
              ) : selectedPost ? (
                <PostDetailPage post={selectedPost} onBack={backFromPost} />
              ) : pendingSlug ? (
                <p
                  className="rounded-lg bg-white p-6 text-center text-slate-600 dark:bg-zinc-800 dark:text-zinc-200"
                  role="status"
                >
                  Carregando notícia...
                </p>
              ) : (
                <NewsFeed
                  posts={posts}
                  loading={loading}
                  error={error}
                  currentPage={currentPage}
                  totalPages={totalPages}
                  pageSize={pageSize ?? NEWS_POSTS_PER_PAGE}
                  hasNewerPosts={hasNewerPosts}
                  hasOlderPosts={hasOlderPosts}
                  onSelectPost={selectPost}
                  onShowNewerPosts={showNewerPosts}
                  onShowOlderPosts={showOlderPosts}
                  onRetry={retry}
                />
              )}
            </div>

            <PortalSidebar ref={asideRef} onGoHome={goHome} />
          </main>
        </div>
      </div>

      <FooterSection groups={footerGroups} contact={contactInfo} />
    </div>
  );
}
