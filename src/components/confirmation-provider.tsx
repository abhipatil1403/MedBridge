"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { EditorialDialog } from "./editorial-dialog";
import { useLanguage } from "@/context/language-context";

type Decision = {
  title: string;
  message: string;
  label?: string;
  danger?: boolean;
};
type Request = Decision & { resolve: (accepted: boolean) => void };
/** No mutation proceeds if the confirmation UI is unavailable. */
export function confirmAction(decision: Decision): Promise<boolean> {
  return new Promise((resolve) => {
    const event = new CustomEvent("medbridge:confirm", {
      cancelable: true,
      detail: { ...decision, resolve },
    });
    window.dispatchEvent(event);
    if (!event.defaultPrevented) resolve(false);
  });
}
export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [requests, setRequests] = useState<Request[]>([]);
  const pending = useRef<Request[]>([]);
  useEffect(() => {
    const receive = (event: Event) => {
      event.preventDefault();
      const request = (event as CustomEvent<Request>).detail;
      pending.current.push(request);
      setRequests([...pending.current]);
    };
    const clear = () => {
      pending.current.splice(0).forEach((r) => r.resolve(false));
      setRequests([]);
    };
    window.addEventListener("medbridge:confirm", receive);
    window.addEventListener("medbridge_auth_changed", clear);
    return () => {
      window.removeEventListener("medbridge:confirm", receive);
      window.removeEventListener("medbridge_auth_changed", clear);
      pending.current.splice(0).forEach((r) => r.resolve(false));
    };
  }, []);
  const finish = (accepted: boolean) => {
    pending.current.shift()?.resolve(accepted);
    setRequests([...pending.current]);
  };
  const request = requests[0];
  return (
    <>
      {children}
      <EditorialDialog
        open={!!request}
        onClose={() => finish(false)}
        title={t(request?.title || "Confirm decision")}
      >
        <p className="text-sm leading-7 text-slate-600">
          {t(request?.message || "")}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            className="editorial-button-secondary"
            onClick={() => finish(false)}
          >
            {t("Keep unchanged")}
          </button>
          <button
            type="button"
            className={
              request?.danger === false
                ? "editorial-button"
                : "rounded-full border border-rose-200 bg-white px-5 py-3 text-sm font-medium text-rose-700 hover:bg-rose-50"
            }
            onClick={() => finish(true)}
          >
            {t(request?.label || "Confirm")}
          </button>
        </div>
      </EditorialDialog>
    </>
  );
}
