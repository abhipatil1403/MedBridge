"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useLanguage } from "@/context/language-context";

type Tone = "success" | "error" | "info";
type Notice = { id: number; message: ReactNode; tone: Tone };
const FeedbackContext = createContext<
  (message: ReactNode, tone?: Tone) => number
>(() => 0);
let sequence = 0;
function messageTone(message: ReactNode): Tone {
  if (typeof message !== "string") return "info";
  if (
    /error|failed|could not|couldn't|unable|unavailable|not saved|try again|not permitted/i.test(
      message,
    )
  )
    return "error";
  return /saved|created|updated|sent|completed|approved|removed|activated|paused|copied|downloaded/i.test(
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
  const [items, setItems] = useState<Notice[]>([]);
  const push = useRef((message: ReactNode, tone: Tone = "info") => {
    const id = ++sequence;
    setItems((old) => [...old.slice(-3), { id, message, tone }]);
    return id;
  }).current;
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
      <div className="feedback-stack" aria-label="Messages">
        {items.map((item) => (
          <Toast
            key={item.id}
            {...item}
            dismiss={() =>
              setItems((old) => old.filter((n) => n.id !== item.id))
            }
          />
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}
function Toast({ message, tone, dismiss }: Notice & { dismiss: () => void }) {
  const { t } = useLanguage();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const remaining = useRef(tone === "error" ? 12000 : 7000);
  const close = useRef(dismiss);
  close.current = dismiss;
  useEffect(() => {
    if (paused) return;
    const start = Date.now();
    const timer = setTimeout(() => close.current(), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - start));
    };
  }, [paused]);
  const Icon =
    tone === "error" ? AlertCircle : tone === "success" ? CheckCircle2 : Info;
  return (
    <div
      className={`feedback-toast feedback-${tone}`}
      role={tone === "error" ? "alert" : "status"}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
    >
      <Icon size={20} aria-hidden="true" />
      <div className="feedback-copy">
        {typeof message === "string" ? t(message) : message}
      </div>
      <button type="button" aria-label={t("Dismiss message")} onClick={dismiss}>
        <X size={17} />
      </button>
    </div>
  );
}
/** Action feedback survives navigation; inline field errors remain next to their form. */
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
  const last = useRef<ReactNode>(undefined);
  useEffect(() => {
    if (!children) {
      last.current = undefined;
      return;
    }
    if (children === last.current) return;
    last.current = children;
    if (!inline)
      push(
        children,
        tone || (role === "alert" ? "error" : messageTone(children)),
      );
  }, [children, role, tone, inline, push]);
  if (!children || !inline) return null;
  return (
    <p
      role={role === "alert" ? "alert" : "status"}
      className={`feedback-inline ${role === "alert" ? "feedback-error" : "feedback-info"} ${className || ""}`}
    >
      {children}
    </p>
  );
}
