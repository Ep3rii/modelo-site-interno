import { type RefObject, useLayoutEffect, useState } from "react";

import {
  NEWS_CARD_ROW_HEIGHT,
  NEWS_MAX_ROWS,
  NEWS_MIN_ROWS,
  NEWS_POSTS_PER_PAGE,
  NEWS_POSTS_PER_PAGE_MOBILE,
  NEWS_POSTS_PER_PAGE_TABLET,
} from "../config/site";

export function computeFeedPageSize(
  viewportWidth: number,
  asideHeight: number,
) {
  if (viewportWidth < 640) {
    return NEWS_POSTS_PER_PAGE_MOBILE;
  }
  // Below lg the aside is rendered after the feed, so there is nothing to match.
  if (viewportWidth < 1024 || asideHeight === 0) {
    return viewportWidth < 1024
      ? NEWS_POSTS_PER_PAGE_TABLET
      : NEWS_POSTS_PER_PAGE;
  }

  const columns = viewportWidth >= 1280 ? 3 : 2;
  const rows = Math.min(
    NEWS_MAX_ROWS,
    Math.max(NEWS_MIN_ROWS, Math.round(asideHeight / NEWS_CARD_ROW_HEIGHT)),
  );
  return rows * columns;
}

const ASIDE_SETTLE_MS = 600;

// Picks how many posts the feed shows so its height follows the aside.
// Returns null until the first stable measurement, to avoid requests with a
// size that changes while the aside content is still loading.
export function useFeedPageSize(asideRef: RefObject<HTMLElement | null>) {
  const [pageSize, setPageSize] = useState<number | null>(null);

  useLayoutEffect(() => {
    let timer: number | undefined;

    const measure = () => {
      // Waits for aside images, whose height is unknown until they load.
      const pending = [
        ...(asideRef.current?.querySelectorAll("img") ?? []),
      ].filter((image) => !image.complete);
      if (window.innerWidth >= 1024 && pending.length > 0) {
        for (const image of pending) {
          image.addEventListener("load", update, { once: true });
          image.addEventListener("error", update, { once: true });
        }
        return;
      }
      setPageSize(
        computeFeedPageSize(
          window.innerWidth,
          asideRef.current?.offsetHeight ?? 0,
        ),
      );
    };
    const update = () => {
      window.clearTimeout(timer);
      // Below lg the size does not depend on the aside, so no waiting is needed.
      if (window.innerWidth < 1024) {
        measure();
        return;
      }
      timer = window.setTimeout(measure, ASIDE_SETTLE_MS);
    };

    update();
    const observer = new ResizeObserver(update);
    if (asideRef.current) {
      observer.observe(asideRef.current);
    }
    window.addEventListener("resize", update);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [asideRef]);

  return pageSize;
}
