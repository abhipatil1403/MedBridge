export function computePartnerScorecard(input: {
  orders: { status?: string | null }[];
  listings: { status?: string | null; is_active?: boolean | null }[];
  enquiryCount: number;
}) {
  const completed = input.orders.filter((o) => o.status === "completed").length;
  const cancelled = input.orders.filter((o) =>
    ["cancelled", "declined"].includes(String(o.status || "")),
  ).length;
  const active = input.orders.filter((o) =>
    ["open", "quoted", "accepted", "confirmed", "in_progress"].includes(String(o.status || "")),
  ).length;
  const finalized = completed + cancelled;
  const completionRate = finalized > 0 ? Math.round((completed / finalized) * 100) : null;
  const cancellationRate = finalized > 0 ? Math.round((cancelled / finalized) * 100) : null;
  const activeListings = input.listings.filter(
    (l) => l.status === "approved" && l.is_active !== false,
  ).length;
  const pendingListings = input.listings.filter((l) => l.status === "pending").length;
  return {
    totalOrders: input.orders.length,
    completed,
    cancelled,
    active,
    completionRate,
    cancellationRate,
    activeListings,
    pendingListings,
    totalListings: input.listings.length,
    enquiryCount: input.enquiryCount,
  };
}
