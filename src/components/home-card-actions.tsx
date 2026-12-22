"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { notify } from "@/components/feedback";
import { useState, useEffect } from "react";
import Link from "@/components/workspace-link";
import { Check, Plus, ArrowUpRight } from "@/components/ui-icons";
import { CompareItem } from "./compare-tray";
export function HomeCardActions({
  id,
  type,
  name,
  slug,
  city,
  specialty,
  accreditations,
  publicRating,
  imageUrl,
  compact = false,
  appearance = "text",
}: {
  id: string;
  type: "hospital" | "doctor";
  name: string;
  slug?: string;
  city?: string;
  specialty?: string;
  accreditations?: string[];
  publicRating?: number | null;
  imageUrl?: string | null;
  compact?: boolean;
  appearance?: "text" | "buttons";
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [compared, setCompared] = useState(false);
  useEffect(() => {
    const sync = () => {
      try {
        setCompared(
          JSON.parse(
            localStorage.getItem("medbridge_compare_items") || "[]",
          ).some((i: CompareItem) => i.id === id),
        );
      } catch {
        setCompared(false);
      }
    };
    sync();
    window.addEventListener("medbridge_compare_updated", sync);
    return () => window.removeEventListener("medbridge_compare_updated", sync);
  }, [id]);
  const toggle = () => {
    try {
      let items: CompareItem[] = JSON.parse(
        localStorage.getItem("medbridge_compare_items") || "[]",
      );
      if (items.some((i) => i.id === id))
        items = items.filter((i) => i.id !== id);
      else {
        if (items.length >= 4) {
          notify("Compare up to four providers");
          return;
        }
        items.push({
          id,
          type,
          name,
          city,
          specialty,
          accreditations,
          public_rating: publicRating || undefined,
          image_url: imageUrl || undefined,
        });
      }
      localStorage.setItem("medbridge_compare_items", JSON.stringify(items));
      window.dispatchEvent(new Event("medbridge_compare_updated"));
      notify(
        items.some((i) => i.id === id)
          ? "Added to comparison."
          : "Removed from comparison.",
        "success",
      );
    } catch {
      notify("Comparison storage unavailable");
    }
  };
  return (
    <div
      className={
        (appearance === "buttons"
          ? "provider-quick-actions "
          : "flex flex-wrap items-center gap-4 text-sm font-medium ") +
        (compact ? "" : "mt-4")
      }
    >
      <button
        onClick={toggle}
        aria-pressed={compared}
        className={
          appearance === "buttons"
            ? "provider-compare-button"
            : "text-slate-500 hover:text-[#0B5C4C]"
        }
      >
        {appearance === "buttons" &&
          (compared ? (
            <Check size={16} aria-hidden="true" />
          ) : (
            <Plus size={16} aria-hidden="true" />
          ))}
        {compared ? uiLabel("Compared") : uiLabel("Compare")}
      </button>
      {slug && (
        <Link
          href={"/" + type + "/" + slug}
          className={
            appearance === "buttons"
              ? "provider-profile-button"
              : "text-slate-500 hover:text-[#0B5C4C]"
          }
        >
          {appearance === "buttons" ? uiLabel("View profile") : uiLabel("View")}
          {appearance === "buttons" && (
            <ArrowUpRight size={16} aria-hidden="true" />
          )}
        </Link>
      )}
      {!compact && (
        <button
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("open_quote_modal", {
                detail: {
                  hospitalId: type === "hospital" ? id : undefined,
                  doctorId: type === "doctor" ? id : undefined,
                  hospitalName: type === "hospital" ? name : undefined,
                  doctorName: type === "doctor" ? name : undefined,
                  specialty,
                },
              }),
            )
          }
          className="ml-auto text-[#0B5C4C]"
        >
          <UiCopy value="Request quote"/>
        </button>
      )}
    </div>
  );
}
