"use client";
import { useEffect, useState } from "react";
export interface CompareItem {
  id: string;
  type: "hospital" | "doctor";
  name: string;
  image_url?: string;
  city?: string;
  specialty?: string;
  accreditations?: string[];
  public_rating?: number;
}
export function useCompareItems() {
  const [items, setItems] = useState<CompareItem[]>([]);
  useEffect(() => {
    const sync = () => {
      try {
        const data = JSON.parse(
          localStorage.getItem("medbridge_compare_items") || "[]",
        );
        setItems(
          Array.isArray(data)
            ? data
                .filter(
                  (i) =>
                    i &&
                    typeof i.id === "string" &&
                    ["hospital", "doctor"].includes(i.type),
                )
                .slice(0, 4)
            : [],
        );
      } catch {
        setItems([]);
      }
    };
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("medbridge_compare_updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("medbridge_compare_updated", sync);
    };
  }, []);
  return items;
}
export function saveCompareItems(items: CompareItem[]) {
  localStorage.setItem("medbridge_compare_items", JSON.stringify(items));
  window.dispatchEvent(new Event("medbridge_compare_updated"));
}
