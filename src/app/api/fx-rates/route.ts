import { NextResponse } from "next/server";

export const revalidate = 43200; // Cache for 12 hours

// Supported currencies matching PRD Section 5.1 top international patient source geographies
const SUPPORTED_CURRENCIES = [
  "USD",
  "AED",
  "SAR",
  "GBP",
  "EUR",
  "INR",
  "BDT",
  "KES",
  "NGN",
  "RUB",
] as const;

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
        for (const curr of SUPPORTED_CURRENCIES) {
          rates[curr] = data.rates[curr] || FALLBACK_RATES[curr];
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
