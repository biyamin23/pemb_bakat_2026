"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Runs an async loader (usually repository reads) and returns its result.
 * `data` is null until the first load finishes. `reload()` runs the loader again.
 * The loader re-runs whenever a value in `deps` changes.
 */
export function useAsyncData<T>(load: () => Promise<T>, deps: readonly unknown[]): { data: T | null; reload: () => void } {
  const [data, setData] = useState<T | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    load().then((result) => {
      if (active) setData(result);
    });
    return () => {
      active = false;
    };
    // `load` is recreated every render; `deps` lists what it actually depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, ...deps]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, reload };
}
