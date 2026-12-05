import Link from "next/link";
export function BrandLink() {
  return (
    <Link
      href="/"
      prefetch
      aria-label="MedBridge India home"
      className="public-navbar-brand medbridge-brand"
    >
      <img src="/medbridge-logo.webp" alt="" width={28} height={28} />
      <span className="hidden sm:inline">
        MedBridge <span className="text-[#0B5C4C]">India</span>
      </span>
    </Link>
  );
}
