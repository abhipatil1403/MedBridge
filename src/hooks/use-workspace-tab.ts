"use client";
import { useSearchParams, usePathname, useRouter } from "next/navigation";

export function useWorkspaceTab<T extends string>(
  allowed: readonly T[],
  fallback: T,
): [T, (value: T) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const requested = params.get("tab") as T;
  const value = allowed.includes(requested) ? requested : fallback;
  return [
    value,
    (next: T) => {
      const query = new URLSearchParams(params.toString());
      query.set("tab", next);
      router.replace(`${pathname}?${query}`, { scroll: false });
    },
  ];
}
