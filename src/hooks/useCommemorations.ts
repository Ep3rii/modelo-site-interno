import { useCallback, useEffect, useState } from "react";

import { fetchCommemorations } from "../services/commemorations";
import type { Commemoration } from "../types/site";
import { useDailyRefresh } from "./useDailyRefresh";

export function useCommemorations() {
  const [commemorations, setCommemorations] = useState<Commemoration[]>([]);
  const [reloadCount, setReloadCount] = useState(0);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  useDailyRefresh(reload);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reloadCount only triggers a new request.
  useEffect(() => {
    let ignore = false;
    fetchCommemorations()
      .then((items) => {
        if (!ignore) {
          setCommemorations(items);
        }
      })
      .catch((error) => console.error("Failed to load commemorations:", error));
    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  return commemorations;
}
