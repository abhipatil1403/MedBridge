"use client";
import {UiCopy} from "@/components/ui-copy";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, X } from "@/components/ui-icons";
import { useCompareItems, saveCompareItems } from "@/lib/compare-store";
import { EditorialDialog } from "./editorial-dialog";
import { CompareClient } from "@/app/compare/compare-client";
export type { CompareItem } from "@/lib/compare-store";
export function CompareTray() {
  const items = useCompareItems();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("open_compare_modal", show);
    return () => window.removeEventListener("open_compare_modal", show);
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  if (
    /^\/ai(?:\/|$)/.test(pathname) ||
    /^\/consultations\/[^/]+\/room(?:\/|$)/.test(pathname)
  )
    return null;
  return (
    <>
      <EditorialDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Compare your options"
        wide
      >
        <CompareClient compact onQuote={() => setOpen(false)} />
      </EditorialDialog>
      {items.length > 0 &&
        !/(?:^\/compare$|\/tools\/compare\/?$)/.test(pathname) && (
          <div
            data-compare-tray
            className="fixed bottom-20 left-3 right-3 z-40 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-full border border-slate-200 bg-white/95 px-5 py-2.5 shadow-sm backdrop-blur-md"
          >
            <div className="hidden max-w-md items-center gap-3 overflow-hidden sm:flex">
              {items.map((item) => (
                <span
                  key={item.id}
                  className="flex min-w-0 items-center gap-1 text-sm text-[#0B1F3A]"
                >
                  <span className="max-w-24 truncate">{item.name}</span>
                  <button
                    onClick={() =>
                      saveCompareItems(items.filter((i) => i.id !== item.id))
                    }
                    aria-label={"Remove " + item.name}
                    className="p-1 text-slate-500"
                  >
                    <X size={14} strokeWidth={1.35} />
                  </button>
                </span>
              ))}
            </div>
            <span className="text-sm sm:hidden">{items.length} <UiCopy value="selected"/></span>
            <button
              onClick={() => saveCompareItems([])}
              className="text-sm text-slate-500 hover:underline"
            >
              <UiCopy value="Clear"/>
            </button>
            <button
              onClick={() => setOpen(true)}
              className="flex shrink-0 items-center gap-2 rounded-full bg-[#0B5C4C] px-4 py-2 text-sm text-white"
            >
              <UiCopy value="Compare Now"/> <ArrowRight size={16} strokeWidth={1.35} />
            </button>
          </div>
        )}
    </>
  );
}
