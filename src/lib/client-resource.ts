"use client";
const resources = new Map<string, { expires: number; value: Promise<any> }>();
/** In-memory UI reads only. No browser persistence; writes and access checks stay live. */
export function clientResource(path: string, ttl = 15000) {
  const existing = resources.get(path);
  if (existing && existing.expires > Date.now()) return existing.value;
  const value = fetch(path, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  })
    .then(async (r) => {
      const data = await r.json();
      if (!r.ok)
        throw Error(
          data.error || "Could not load this information. Please retry.",
        );
      return data;
    })
    .catch((e) => {
      resources.delete(path);
      throw e;
    });
  resources.set(path, { value, expires: Date.now() + ttl });
  return value;
}
export function clearClientResources() {
  resources.clear();
}
if (typeof window !== "undefined")
  window.addEventListener("medbridge_auth_changed", clearClientResources);
