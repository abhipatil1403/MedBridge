import { NextResponse } from "next/server";
import currencyRegions from "@/data/region-currencies.json";

export const revalidate = 43200; // Cache for 12 hours

// Hardcoded resilient fallback exchange rates (Base USD = 1.0)
const FALLBACK_RATES: Record<string, number> = {
  USD: 1.0,
  AED: 3.6725,
  SAR: 3.75,
  GBP: 0.79,
  EUR: 0.92,
  INR: 86.85,
  BDT: 122.5,
  KES: 129.5,
  NGN: 1485.0,
  RUB: 97.2,
  SGD: 1.35,
};

let cachedRates: {
  rates: Record<string, number>;
  timestamp: number;
  source: "live_api" | "fallback_offline";
} | null = null;
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export async function GET() {
  const now = Date.now();

  // Return memory cache if fresh
  if (cachedRates && now - cachedRates.timestamp < CACHE_TTL_MS) {
    return NextResponse.json({
      base: "USD",
      rates: cachedRates.rates,
      source: cachedRates.source,
      timestamp: cachedRates.timestamp,
    });
  }

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 43200 },
      signal: AbortSignal.timeout(5000),
    });

    if (res.ok) {
      const data = await res.json();
      if (data && data.rates) {
        const rates: Record<string, number> = {};
        for (const curr of currencyRegions.currencies.map((c) => c.code)) {
          const rate = Number(data.rates[curr]);
          if (Number.isFinite(rate) && rate > 0) rates[curr] = rate;
        }
        cachedRates = { rates, timestamp: now, source: "live_api" };
        return NextResponse.json({
          base: "USD",
          rates,
          source: "live_api",
          timestamp: now,
        });
      }
    }
  } catch (error) {
    console.warn("FX Rate API fetch failed, using fallback rates:", error);
  }

  // Resilient fallback
  cachedRates = {
    rates: FALLBACK_RATES,
    timestamp: now,
    source: "fallback_offline",
  };
  return NextResponse.json({
    base: "USD",
    rates: FALLBACK_RATES,
    source: "fallback_offline",
    timestamp: now,
  });
}
