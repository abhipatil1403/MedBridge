"use client";
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";
import { X } from "@/components/ui-icons";
import { useLanguage } from "@/context/language-context";

type Tone = "success" | "error" | "info";
type Notice = { id: number; message: ReactNode; tone: Tone };
const FeedbackContext = createContext<
  ((message: ReactNode, tone?: Tone) => number) | null>(null);
let sequence = 0;
function messageTone(message: ReactNode): Tone {
  if (typeof message !== "string") return "info";
  if (
    /error|fail(?:ed|ure)|could not|couldn.t|unable|unavailable|not saved|not found|not sent|not allowed|try again|not permitted|invalid|incorrect|denied|expired|mismatch|rejected|required|must |please enter|please select|already recorded|cannot|can.t |not authorised|not authorized|exceeds|check (?:the |your |details)|missing|blocked|unauthorized/i.test(
      message,
    )
  )
    return "error";
  return /saved|created|updated|sent|completed|approved|removed|activated|paused|copied|downloaded|successful|confirmed|registered|booked|linked|submitted|restored|received|marked as read/i.test(
    message,
  )
    ? "success"
    : "info";
}
export function notify(message: string, tone?: Tone) {
  window.dispatchEvent(
    new CustomEvent("medbridge:feedback", {
      detail: { message, tone: tone || messageTone(message) },
    }),
  );
}
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const {t}=useLanguage();
  const [items, setItems] = useState<Notice[]>([]);
  const [heights, setHeights] = useState<Record<number, number>>({});
  const stackRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false),
    [focused, setFocused] = useState(false);
  const expanded = hovered || focused;
  const measure = useCallback(
    (id: number, height: number) =>
      setHeights((old) =>
        old[id] === height ? old : { ...old, [id]: height },
      ),
    [],
  );
  const push = useRef((message: ReactNode, tone: Tone = "info") => {
    const id = ++sequence;
    setItems(old=>[...old.filter(n=>typeof message!=="string"||n.message!==message||n.tone!==tone).slice(-3),{id,message,tone}]);
    return id;
  }).current;
  useEffect(() => {
    if (!stackRef.current?.contains(document.activeElement)) setFocused(false);
    setHeights((old) =>
      Object.fromEntries(
        Object.entries(old).filter(([id]) =>
          items.some((item) => item.id === Number(id)),
        ),
      ),
    );
    if (!items.length) {
      setHovered(false);
      setFocused(false);
    }
  }, [items]);
  useEffect(() => {
    const receive = (event: Event) => {
      const d = (event as CustomEvent).detail;
      push(d.message, d.tone);
    };
    const clear = () => setItems([]);
    window.addEventListener("medbridge:feedback", receive);
    window.addEventListener("medbridge_auth_changed", clear);
    return () => {
      window.removeEventListener("medbridge:feedback", receive);
      window.removeEventListener("medbridge_auth_changed", clear);
    };
  }, [push]);
  return (
    <FeedbackContext.Provider value={push}>
      {children}
      <div
        ref={stackRef}
        className="feedback-stack"
        aria-label={t("Notifications")}
        data-expanded={expanded}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
        }}
        style={{
          height: items.length
            ? expanded
              ? items
                  .slice(-4)
                  .reduce((sum, item) => sum + (heights[item.id] || 58) + 8, -8)
              : (heights[items[items.length - 1].id] || 58) +
                Math.min(items.length - 1, 3) * 14
            : 0,
        }}
      >
        {items.map((item, index) => (
          <div
            key={item.id}
            className="feedback-toast-layer"
            hidden={index < items.length - 4}
            style={
              {
                "--toast-depth": Math.min(items.length - 1 - index, 3),
                "--toast-offset":
                  items
                    .slice(index + 1)
                    .reduce(
                      (sum, next) => sum + (heights[next.id] || 58) + 8,
                      0,
                    ) + "px",
                zIndex: index + 1,
              } as CSSProperties
            }
          >
            <Toast
              {...item}
              paused={expanded}
              measure={measure}
              dismiss={() =>
                setItems((old) => old.filter((n) => n.id !== item.id))
              }
            />
          </div>
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}
function Toast({
  id,
  message,
  tone,
  dismiss,
  paused,
  measure,
}: Notice & {
  dismiss: () => void;
  paused: boolean;
  measure: (id: number, height: number) => void;
}) {
  const { t } = useLanguage();
  const [leaving, setLeaving] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const startExit = useCallback(() => setLeaving(true), []);
  useLayoutEffect(() => {
    const update = () =>
      measure(id, Math.ceil(ref.current?.getBoundingClientRect().height || 58));
    update();
    if (typeof ResizeObserver === "undefined" || !ref.current) return;
    const observer = new ResizeObserver(update);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [id, measure]);
  const remaining = useRef(tone === "error" ? 12000 : 7000);
  const remove = useRef(dismiss);
  remove.current = dismiss;
  const close = useRef(dismiss);
  close.current = startExit;
  useEffect(() => {
    if (paused || leaving) return;
    const start = Date.now();
    const timer = setTimeout(() => close.current(), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - start));
    };
  }, [paused, leaving]);
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(
      () => remove.current(),
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : 180,
    );
    return () => clearTimeout(timer);
  }, [leaving]);
  return (
    <div
      ref={ref}
      className={`feedback-toast feedback-${tone}${leaving ? " feedback-toast-exit" : ""}`}
      role={tone === "error" ? "alert" : "status"}
      aria-hidden={leaving || undefined}
    >
      <div className="feedback-copy">
        {typeof message === "string" ? t(message) : message}
      </div>
      <button
        type="button"
        disabled={leaving}
        aria-label={t("Dismiss message")}
        onClick={startExit}
      >
        <X size={18} />
      </button>
    </div>
  );
}
/** Keep a visible fallback when mounted outside the app shell. */
export function FeedbackMessage({
  children,
  role,
  tone,
  className,
  inline = false,
}: {
  children: ReactNode;
  role?: string;
  tone?: Tone;
  className?: string;
  inline?: boolean;
}) {
  const push = useContext(FeedbackContext);
  const {messages,t}=useLanguage();
  const last = useRef<ReactNode>(undefined);
  useEffect(() => {
    if (!children) {
      last.current = undefined;
      return;
    }
    if (children === last.current) return;
    last.current = children;
    const original=typeof children==="string"&&messageTone(children)==="info"
      ?Object.keys(messages).find(key=>messages[key]===children)||children:children;
    if (push&&!inline)
      push(
        children,
        tone || (role === "alert" ? "error" : messageTone(original)),
      );
  }, [children, role, tone, inline, push,messages]);
  if (!children || (!inline&&push)) return null;
  return (
    <p
      role={role === "alert" ? "alert" : "status"}
      className={`feedback-inline ${role === "alert" ? "feedback-error" : "feedback-info"} ${className || ""}`}
    >
      {typeof children==="string"?t(children):children}
    </p>
  );
}
