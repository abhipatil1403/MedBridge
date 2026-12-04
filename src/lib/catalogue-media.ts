/** Named providers must never inherit a generic stock photo as their identity. */
export function providerPhoto(
  src: string | null | undefined,
  type: "hospital" | "doctor",
) {
  if (!src) return null;
  if (
    /(?:images\.unsplash\.com|hospital-atrium|hero-care-hub|concierge-arrival|teleconsult-doctor|placeholder|default-doctor)/i.test(
      src,
    )
  )
    return null;
  if (src.startsWith("/") && !src.startsWith("//")) return src;
  try {
    const url = new URL(src);
    if (url.protocol !== "https:") return null;
    if (
      url.hostname === "static.medigence.com" &&
      new RegExp(`^/uploads/${type}/images/`).test(url.pathname)
    )
      url.hostname = "medigence.com";
    return url.href;
  } catch {
    return null;
  }
}
