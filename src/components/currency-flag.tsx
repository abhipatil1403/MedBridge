"use client";
import { useState } from "react";
import Image from "next/image";
import assets from "@/data/currency-flag-assets.json";
const available: readonly string[] = assets;
export function CurrencyFlag({ code }: { code: string }) {
  const [failed, setFailed] = useState(false);
  const path = `/images/flags/${code.toLowerCase()}.webp`;
  const countries: Record<string, string> = {
    USD: "US",
    AED: "AE",
    SAR: "SA",
    GBP: "UK",
    EUR: "EU",
    INR: "IN",
    BDT: "BD",
    KES: "KE",
    NGN: "NG",
    RUB: "RU",
  };
  return (
    <span
      className="inline-flex h-4 w-6 shrink-0 items-center justify-center overflow-hidden rounded-[2px] bg-slate-100 text-[9px] font-semibold text-slate-500 ring-1 ring-slate-200/70"
      aria-hidden="true"
    >
      {available.includes(path) && !failed ? (
        <Image
          src={path}
          alt=""
          width={24}
          height={16}
          sizes="24px"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        countries[code] || code
      )}
    </span>
  );
}
