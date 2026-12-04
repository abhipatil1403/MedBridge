"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
export function useRealtimeSync(tables: string[], onUpdate?: () => void) {
  const router = useRouter();
  const callback = useRef(onUpdate);
  callback.current = onUpdate;
  const key = [...new Set(tables)].sort().join(",");
  useEffect(() => {
    if (!key) return;
    let upstreamReady = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        router.refresh();
        callback.current?.();
      }, 200);
    };
    const events = new EventSource(
      "/api/realtime?tables=" + encodeURIComponent(key),
    );
    events.addEventListener("invalidate", refresh);
    events.addEventListener("ready", () => {
      upstreamReady = true;
      refresh();
    });
    events.addEventListener("error", () => {
      upstreamReady = false;
    });
    events.addEventListener("unavailable", () => {
      upstreamReady = false;
    });
    window.addEventListener("focus", refresh);
    const recovery = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 30000);
    return () => {
      events.close();
      clearTimeout(timer);
      clearInterval(recovery);
      window.removeEventListener("focus", refresh);
    };
  }, [key, router]);
}
