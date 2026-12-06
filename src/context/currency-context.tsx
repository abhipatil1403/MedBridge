"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import currencyRegions from "@/data/region-currencies.json";

export type SupportedCurrency = string;

export interface CurrencyMeta {
  code: SupportedCurrency;
  symbol: string;
  label: string;
  country: string;
  flag: string;
}

const FEATURED_CURRENCIES: CurrencyMeta[] = [
  {
    code: "USD",
    symbol: "$",
    label: "USD ($)",
    country: "United States",
    flag: "/images/flags/usd.webp",
  },
  {
    code: "AED",
    symbol: "د.إ",
    label: "AED (د.إ)",
    country: "United Arab Emirates",
    flag: "/images/flags/aed.webp",
  },
  {
    code: "SAR",
    symbol: "﷼",
    label: "SAR (﷼)",
    country: "Saudi Arabia",
    flag: "/images/flags/sar.webp",
  },
  {
    code: "GBP",
    symbol: "£",
    label: "GBP (£)",
    country: "United Kingdom",
    flag: "/images/flags/gbp.webp",
  },
  {
    code: "EUR",
    symbol: "€",
    label: "EUR (€)",
    country: "European Union",
    flag: "/images/flags/eur.webp",
  },
  {
    code: "INR",
    symbol: "₹",
    label: "INR (₹)",
    country: "India",
    flag: "/images/flags/inr.webp",
  },
  {
    code: "BDT",
    symbol: "৳",
    label: "BDT (৳)",
    country: "Bangladesh",
    flag: "/images/flags/bdt.webp",
  },
  {
    code: "KES",
    symbol: "KSh",
    label: "KES (KSh)",
    country: "Kenya",
    flag: "/images/flags/kes.webp",
  },
  {
    code: "NGN",
    symbol: "₦",
    label: "NGN (₦)",
    country: "Nigeria",
    flag: "/images/flags/ngn.webp",
  },
  {
    code: "RUB",
    symbol: "₽",
    label: "RUB (₽)",
    country: "Russia",
    flag: "/images/flags/rub.webp",
  },
  {
    code: "SGD",
    symbol: "S$",
    label: "SGD (S$)",
    country: "Singapore",
    flag: "/images/flags/sgd.webp",
  },
];
export const CURRENCIES: CurrencyMeta[] = [
  ...FEATURED_CURRENCIES,
  ...currencyRegions.currencies.filter(
    (c) => !FEATURED_CURRENCIES.some((f) => f.code === c.code),
  ),
];

export const FALLBACK_RATES: Record<SupportedCurrency, number> = {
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

interface CurrencyContextValue {
  selectedCurrency: SupportedCurrency;
  setCurrency: (code: SupportedCurrency) => void;
  rates: Record<SupportedCurrency, number>;
  currencies: CurrencyMeta[];
  currentMeta: CurrencyMeta;
  convertPrice: (amountUsd: number) => number;
  formatAmount: (
    amountUsd: number,
    options?: { maximumFractionDigits?: number },
  ) => string;
  formatRange: (minUsd: number, maxUsd?: number | null) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(
  undefined,
);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [selectedCurrency, setSelectedCurrency] =
    useState<SupportedCurrency>("USD");
  const [rates, setRates] =
    useState<Record<SupportedCurrency, number>>(FALLBACK_RATES);

  // Load persisted currency on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(
        "medbridge_selected_currency",
      ) as SupportedCurrency;
      if (saved && CURRENCIES.some((c) => c.code === saved)) {
        setSelectedCurrency(saved);
      }
    } catch {
      // Ignore storage errors
    }

    // Fetch live FX rates
    fetch("/api/fx-rates")
      .then((res) => res.json())
      .then((data) => {
        if (data && data.rates) {
          setRates((prev) => ({
            ...prev,
            ...data.rates,
          }));
        }
      })
      .catch((err) => {
        console.warn("Using fallback rates for currency context:", err);
      });

    const handleCurrencyEvent = (e: Event) => {
      const custom = e as CustomEvent<{ currency?: SupportedCurrency }>;
      if (
        custom.detail?.currency &&
        CURRENCIES.some((c) => c.code === custom.detail.currency)
      ) {
        setSelectedCurrency(custom.detail.currency);
      }
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (
        e.key === "medbridge_selected_currency" &&
        e.newValue &&
        CURRENCIES.some((c) => c.code === e.newValue)
      ) {
        setSelectedCurrency(e.newValue as SupportedCurrency);
      }
    };

    window.addEventListener("medbridge_currency_changed", handleCurrencyEvent);
    window.addEventListener("storage", handleStorageEvent);

    return () => {
      window.removeEventListener(
        "medbridge_currency_changed",
        handleCurrencyEvent,
      );
      window.removeEventListener("storage", handleStorageEvent);
    };
  }, []);

  const setCurrency = useCallback((code: SupportedCurrency) => {
    if (!CURRENCIES.some((c) => c.code === code)) return;
    setSelectedCurrency(code);
    try {
      localStorage.setItem("medbridge_selected_currency", code);
      document.cookie = `medbridge_currency=${code}; path=/; max-age=31536000; SameSite=Lax`;
      window.dispatchEvent(
        new CustomEvent("medbridge_currency_changed", {
          detail: { currency: code },
        }),
      );
    } catch {
      // Ignore storage errors
    }
  }, []);

  const convertPrice = useCallback(
    (amountUsd: number) => {
      if (amountUsd == null || isNaN(amountUsd)) return 0;
      const rate = rates[selectedCurrency];
      if (!Number.isFinite(rate) || rate <= 0) return NaN;
      return Math.round(amountUsd * rate);
    },
    [rates, selectedCurrency],
  );

  const currentMeta = useMemo(() => {
    return CURRENCIES.find((c) => c.code === selectedCurrency) || CURRENCIES[0];
  }, [selectedCurrency]);

  const formatAmount = useCallback(
    (amountUsd: number, options?: { maximumFractionDigits?: number }) => {
      const converted = convertPrice(amountUsd);
      if (!Number.isFinite(converted)) return "Exchange rate unavailable";
      const isIntegerCurrency = [
        "INR",
        "BDT",
        "KES",
        "NGN",
        "RUB",
        "USD",
        "AED",
        "SAR",
        "EUR",
        "GBP",
      ].includes(selectedCurrency);

      try {
        const formattedNumber = new Intl.NumberFormat("en-US", {
          maximumFractionDigits:
            options?.maximumFractionDigits ?? (isIntegerCurrency ? 0 : 2),
        }).format(converted);

        if (["AED", "SAR", "KES", "BDT"].includes(selectedCurrency)) {
          return `${currentMeta.symbol} ${formattedNumber}`;
        }
        return `${currentMeta.symbol}${formattedNumber}`;
      } catch {
        return `${currentMeta.symbol}${converted.toLocaleString()}`;
      }
    },
    [convertPrice, currentMeta.symbol, selectedCurrency],
  );

  const formatRange = useCallback(
    (minUsd: number, maxUsd?: number | null) => {
      const minFormatted = formatAmount(minUsd);
      if (maxUsd && maxUsd > minUsd) {
        const maxFormatted = formatAmount(maxUsd);
        return `${minFormatted} – ${maxFormatted}`;
      }
      return minFormatted;
    },
    [formatAmount],
  );

  const value = useMemo(
    () => ({
      selectedCurrency,
      setCurrency,
      rates,
      currencies: CURRENCIES,
      currentMeta,
      convertPrice,
      formatAmount,
      formatRange,
    }),
    [
      selectedCurrency,
      setCurrency,
      rates,
      currentMeta,
      convertPrice,
      formatAmount,
      formatRange,
    ],
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return context;
}
