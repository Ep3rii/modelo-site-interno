import { useEffect, useRef } from "react";

import { SIDEBAR_REFRESH_INTERVAL_MS } from "../config/site";

const localDay = () => new Date().toDateString();

// Calls refresh every 30 min, when the tab becomes visible again and when the day changes.
export function useDailyRefresh(refresh: () => void) {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    let lastRefreshDay = localDay();

    const run = () => {
      lastRefreshDay = localDay();
      refreshRef.current();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        run();
      }
    };
    const tick = () => {
      if (document.visibilityState === "visible") {
        run();
      }
    };
    const dayWatcher = window.setInterval(() => {
      if (
        localDay() !== lastRefreshDay &&
        document.visibilityState === "visible"
      ) {
        run();
      }
    }, 60_000);
    const interval = window.setInterval(tick, SIDEBAR_REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearInterval(dayWatcher);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
}
