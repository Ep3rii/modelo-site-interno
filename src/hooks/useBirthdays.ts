import { useCallback, useEffect, useState } from "react";

import { fetchBirthdays } from "../services/birthdays";
import type { Birthday } from "../types/site";
import { useDailyRefresh } from "./useDailyRefresh";

export function useBirthdays() {
  const [birthdays, setBirthdays] = useState<Birthday[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  useDailyRefresh(reload);

  useEffect(() => {
    let ignore = false;
    fetchBirthdays()
      .then((items) => {
        if (!ignore) {
          setBirthdays(items);
          setError(false);
        }
      })
      .catch((requestError) => {
        console.error("Failed to load birthdays:", requestError);
        // Keeps the last good list on background failures.
        if (!ignore && reloadCount === 0) {
          setError(true);
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  return { birthdays, loading, error };
}
