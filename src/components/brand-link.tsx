import {UiCopy} from "@/components/ui-copy";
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
        <UiCopy value="MedBridge"/> <span className="text-[#0B5C4C]"><UiCopy value="India"/></span>
      </span>
    </Link>
  );
}
