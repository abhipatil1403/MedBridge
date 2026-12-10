"use client";
import { useState, type ComponentType } from "react";
import Image from "next/image";
import {
  Activity,
  Accessibility,
  Baby,
  Bone,
  HeartPulse,
  PersonStanding,
  Ribbon,
  ShieldPlus,
} from "@/components/ui-icons";
import available from "@/data/landing-assets.json";
import { procedureIconAssets } from "@/data/procedure-icon-assets";
const availableAssets: readonly string[] = available;
const icons: Record<
  string,
  ComponentType<{ size?: number; strokeWidth?: number }>
> = {
  Activity,
  Accessibility,
  Baby,
  Bone,
  HeartPulse,
  PersonStanding,
  Ribbon,
  ShieldPlus,
};
export function ProcedureArtwork({
  slug,
  icon,
  size = 48,
  eager = false,
}: {
  slug: string;
  icon: string;
  size?: number;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const custom = `/images/procedures/${slug}.webp`;
  const supplied = procedureIconAssets[slug];
  const src = availableAssets.includes(custom) ? custom
    : supplied ? `/images/icons/web/${supplied}.webp` : custom;
  const Icon = icons[icon] || Activity;
  return (
    <span className="landing-procedure-icon" aria-hidden="true">
      {(availableAssets.includes(src) || supplied) && !failed ? (
        <Image
          src={src}
          alt=""
          width={size}
          height={size}
          sizes={`${size}px`}
          loading={eager ? "eager" : "lazy"}
          onError={() => setFailed(true)}
        />
      ) : (
        <Icon size={32} strokeWidth={1.3} />
      )}
    </span>
  );
}
export function DestinationArtwork({
  slug,
  name,
}: {
  slug: string;
  name: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = `/images/destinations/${slug}.webp`;
  return (
    <div
      className={`landing-destination-art landing-destination-${slug}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">
        <circle cx="375" cy="75" r="42" fill="currentColor" opacity=".08" />
        <path
          d="M0 300H480M38 300V199H102V300M125 300V169H171V300M195 300V115H278V300M305 300V188H359V300M382 300V146H443V300M212 115V90H261V115M218 300V239A18 18 0 0 1 254 239V300"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          opacity=".4"
        />
        <path
          d="M48 218H91M48 241H91M139 191H158M139 216H158M317 208H346M395 169H430M395 193H430M395 217H430"
          stroke="currentColor"
          strokeWidth="2"
          opacity=".25"
        />
      </svg>
      <span>{name}</span>
      {availableAssets.includes(src) && !failed && (
        <Image
          src={src}
          alt=""
          width={1200}
          height={900}
          sizes="(max-width: 1023px) 50vw, 33vw"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
