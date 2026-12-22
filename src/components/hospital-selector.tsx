"use client";
import {UiCopy} from "@/components/ui-copy";
import { usePathname, useRouter } from "next/navigation";
export function HospitalSelector({
  hospitals,
  selected = "",
}: {
  hospitals: { id: string; name: string; city: string }[];
  selected?: string;
}) {
  const router = useRouter(),
    pathname = usePathname();
  return (
    <label className="block text-sm mb-6">
      <UiCopy value="Hospital"/>
      <select
        className="editorial-field mt-2"
        value={selected}
        onChange={(e) =>
          router.push(
            pathname + (e.target.value ? "?hospital=" + e.target.value : ""),
          )
        }
      >
        <option value="">Choose a hospital to manage</option>
        {hospitals.map((h) => (
          <option key={h.id} value={h.id}>
            {h.name} · {h.city}
          </option>
        ))}
      </select>
    </label>
  );
}
