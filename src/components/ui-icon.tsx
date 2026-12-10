"use client";

import { forwardRef, useId } from "react";
import type { LucideIcon, LucideProps } from "lucide-react";

/** Use the supplied artwork as an alpha mask so inverse and semantic colours
 * follow the surrounding control, just as the previous SVG icons did. */
export function createAssetIcon(name: string, asset: string): LucideIcon {
  const Icon = forwardRef<SVGSVGElement, LucideProps>(function AssetIcon(
    { size = 24, color = "currentColor", className = "", children,
      absoluteStrokeWidth: _absoluteStrokeWidth, ...props }, ref,
  ) {
    const maskId = `mb-icon-${useId().replace(/:/g, "")}`;
    const file = name === "Star" && props.fill && props.fill !== "none"
      ? "star-filled" : asset;
    const directional = /^Arrow(Left|Right|Up|Down|UpRight)$/.test(name);
    const dropdownChevron = name === "ChevronDown";
    const dimension = dropdownChevron ? 14 : size;
    return (
      <svg ref={ref} width={dimension} height={dimension} viewBox="0 0 24 24"
        fill="none" color={color} aria-hidden="true"
        className={`lucide medbridge-icon ${directional ? "medbridge-direction-icon" : ""} ${dropdownChevron ? "medbridge-dropdown-chevron" : ""} ${className}`} {...props}>
        <defs>
          <mask id={maskId} x="0" y="0" width="24" height="24"
            maskUnits="userSpaceOnUse" style={{ maskType: "alpha" }}>
            <image href={`/images/icons/web/${file}.webp`}
              x={directional ? 3 : 0} y={directional ? 3 : 0}
              width={directional ? 18 : 24} height={directional ? 18 : 24} />
          </mask>
        </defs>
        <rect x="0" y="0" width="24" height="24" stroke="none"
          fill="currentColor" mask={`url(#${maskId})`} />
        {children}
      </svg>
    );
  });
  Icon.displayName = `MedBridge${name}`;
  return Icon;
}
