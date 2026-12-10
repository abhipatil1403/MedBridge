import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight } from "./ui-icons";

export function ActionArrow({ external = false }: { external?: boolean }) {
  const Icon = external ? ArrowUpRight : ArrowRight;
  return <Icon size={16} className="action-arrow" aria-hidden="true" />;
}

/** Keep translated or conditional labels as text; render their trailing arrow
 * with the same supplied asset as other actions instead of a font glyph. */
export function ActionLabel({ children }: { children: ReactNode }) {
  if (typeof children !== "string") return <>{children}</>;
  const match = children.match(/^([\s\S]*?)\s*([→↗])\s*$/);
  if (!match) return <>{children}</>;
  return <span className="action-label">{match[1]}<ActionArrow external={match[2] === "↗"} /></span>;
}
