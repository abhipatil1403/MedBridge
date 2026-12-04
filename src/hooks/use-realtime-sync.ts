"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
const pendingRefreshes = new Map<object, ReturnType<typeof setTimeout>>();
function refreshRoute(router: ReturnType<typeof useRouter>) {
  clearTimeout(pendingRefreshes.get(router));
  pendingRefreshes.set(
    router,
    setTimeout(() => {
      pendingRefreshes.delete(router);
      router.refresh();
    }, 200),
  );
}
export function useRealtimeSync(tables: string[], onUpdate?: () => void) {
  const router = useRouter();
  const callback = useRef(onUpdate);
  callback.current = onUpdate;
  const key = [...new Set(tables)].sort().join(",");
  useEffect(() => {
    if (!key) return;
    let upstreamReady = false;
    let hasConnected = false;
    let lastUpdate = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        lastUpdate = Date.now();
        if (callback.current) callback.current();
        else refreshRoute(router);
      }, 200);
    };
    const events = new EventSource(
      "/api/realtime?tables=" + encodeURIComponent(key),
    );
    events.addEventListener("invalidate", refresh);
    events.addEventListener("ready", () => {
      upstreamReady = true;
      if (hasConnected) refresh();
      hasConnected = true;
    });
    events.addEventListener("error", () => {
      upstreamReady = false;
    });
    events.addEventListener("unavailable", () => {
      upstreamReady = false;
    });
    window.addEventListener("focus", refresh);
    const recovery = setInterval(() => {
      if (
        document.visibilityState === "visible" &&
        (!upstreamReady || Date.now() - lastUpdate >= 60000)
      )
        refresh();
    }, 30000);
    return () => {
      events.close();
      clearTimeout(timer);
      clearInterval(recovery);
      window.removeEventListener("focus", refresh);
    };
  }, [key, router]);
}
