"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function HeroTriageBar() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const p = new URLSearchParams();
        if (search.trim()) p.set("search", search.trim());
        if (city) p.set("city", city);
        router.push("/hospitals?" + p);
      }}
      className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-2 sm:flex-row sm:items-center sm:rounded-full"
    >
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Procedure or specialty"
        placeholder="Procedure or specialty"
        className="min-w-0 flex-1 bg-transparent px-4 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-full"
      />
      <select
        value={city}
        onChange={(e) => setCity(e.target.value)}
        aria-label="City"
        className="border-slate-200 bg-transparent px-4 py-3 text-base text-slate-600 outline-none sm:w-36 sm:border-l"
      >
        <option value="">City</option>
        {[
          "Delhi",
          "Gurgaon",
          "Mumbai",
          "Chennai",
          "Bangalore",
          "Hyderabad",
        ].map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <button className="rounded-full bg-[#0B5C4C] px-6 py-3 text-base font-medium text-white hover:bg-[#0B5C4C]">
        Search →
      </button>
    </form>
  );
}
