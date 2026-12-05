"use client";

let pending: Promise<any> | null = null;
let expires = 0;
/** Deduplicate booking checks in memory; the booking API always rechecks access. */
export function bookingIdentity() {
  if (!pending || Date.now() > expires) {
    expires = Date.now() + 30_000;
    pending = fetch("/api/consultations/identity", {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    })
      .then(async (response) => {
        if (response.status === 401) return null;
        const data = await response.json();
        if (!response.ok)
          throw Error(
            data.error || "Could not check your sign-in. Please retry.",
          );
        return data.actor;
      })
      .catch((error) => {
        pending = null;
        expires = 0;
        throw error;
      });
  }
  return pending;
}
export function clearBookingIdentity() {
  pending = null;
  expires = 0;
}
if (typeof window !== "undefined")
  window.addEventListener("medbridge_auth_changed", clearBookingIdentity);
