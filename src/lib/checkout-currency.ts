export const CHECKOUT_CURRENCIES = [
  "INR",
  "USD",
  "GBP",
  "EUR",
  "AED",
  "SAR",
  "SGD",
  "BDT",
  "KES",
  "NGN",
  "RUB",
];
export function enabledCheckoutCurrencies(
  config = process.env.RAZORPAY_CHECKOUT_CURRENCIES || "INR",
) {
  return [
    ...new Set([
      "INR",
      ...config
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter((c) => CHECKOUT_CURRENCIES.includes(c)),
    ]),
  ];
}
export function checkoutAmount(usd: unknown, rate: unknown) {
  const fee = Number(usd),
    fx = Number(rate);
  if (!Number.isFinite(fee) || fee <= 0 || !Number.isFinite(fx) || fx <= 0)
    throw Error(
      "The consultation fee or payment exchange rate is unavailable.",
    );
  const amount = Math.round(fee * fx * 100);
  if (amount < 100 || amount > 50000000)
    throw Error("This fee cannot be paid online. Contact the care team.");
  return amount;
}
