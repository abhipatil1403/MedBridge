"use client";
import { useState, useEffect } from "react";
import Link from "@/components/workspace-link";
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
}) {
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
          alert("Compare up to four providers");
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
    } catch {
      alert("Comparison storage unavailable");
    }
  };
  return (
    <div
      className={
        "flex flex-wrap items-center gap-4 text-sm font-medium " +
        (compact ? "" : "mt-4")
      }
    >
      <button
        onClick={toggle}
        aria-pressed={compared}
        className="text-slate-500 hover:text-[#0B5C4C]"
      >
        {compared ? "Compared" : "Compare"}
      </button>
      {slug && (
        <Link
          href={"/" + type + "/" + slug}
          className="text-slate-500 hover:text-[#0B5C4C]"
        >
          View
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
          Request quote
        </button>
      )}
    </div>
  );
}
