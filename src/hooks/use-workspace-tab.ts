"use client";
import { useSearchParams, usePathname } from "next/navigation";

export function useWorkspaceTab<T extends string>(
  allowed: readonly T[],
  fallback: T,
): [T, (value: T) => void] {
  const params = useSearchParams();
  const pathname = usePathname();
  const requested = params.get("tab") as T;
  const value = allowed.includes(requested) ? requested : fallback;
  return [
    value,
    (next: T) => {
      const query = new URLSearchParams(params.toString());
      query.set("tab", next);
      // Tab panels already have their data. Next integrates native history with
      // useSearchParams, so changing the selection does not refetch the page.
      window.history.replaceState(
        null,
        "",
        `${pathname}?${query}${window.location.hash}`,
      );
    },
  ];
}
