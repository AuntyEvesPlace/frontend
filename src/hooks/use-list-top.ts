"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Searching or picking a class from halfway down the page starts the new list at
 * its top, just under the sticky search bar. Does nothing when it is in view.
 */
export function useListTop(search: string, classFilter: string) {
  const finderRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!finderRef.current || !listRef.current) return;
    const gap =
      listRef.current.getBoundingClientRect().top -
      finderRef.current.getBoundingClientRect().bottom;
    if (gap < 0) window.scrollBy(0, gap - 12);
  }, [search, classFilter]);

  return { finderRef, listRef };
}
