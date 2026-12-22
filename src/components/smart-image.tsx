"use client";
import {UiCopy} from "@/components/ui-copy";
import { useEffect, useId, useRef, useState } from "react";
import { providerPhoto } from "@/lib/catalogue-media";
import { Building2 } from "@/components/ui-icons";
export type SmartImageAspect = "16/10" | "16/9" | "4/3" | "square" | "auto";
const LOCAL: Record<string, string> = {
  "/images/hero-care-hub.jpg": "/images/hero-care-hub.webp",
  "/images/concierge-arrival.jpg": "/images/concierge-arrival.webp",
  "/images/hospital-atrium.jpg": "/images/hospital-atrium.webp",
  "/images/teleconsult-doctor.jpg": "/images/teleconsult-doctor.webp",
};
const CARE_PHOTO =
  "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?q=80&w=1200&auto=format&fit=crop";
export function clinicalInitials(name: string) {
  return (
    name
      .replace(/^\s*(?:dr|prof)\.?\s+/i, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "MD"
  );
}
function Architecture() {
  const id = useId();
  return (
    <svg
      viewBox="0 0 640 400"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x2="1" y2="1">
          <stop stopColor="#edf3f1" />
          <stop offset="1" stopColor="#dbe8e4" />
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill={"url(#" + id + ")"} />
      <path d="M0 360 200 190H440L640 360" fill="#fff" fillOpacity=".6" />
      <path
        d="M120 360V70H520V360M180 360V105H460V360M240 360V140H400V360"
        fill="none"
        stroke="#fff"
        strokeWidth="20"
      />
      <path
        d="M0 360H640M200 190H440M320 190V400"
        stroke="#b8cec5"
        strokeWidth="2"
      />
      <rect
        x="292"
        y="200"
        width="56"
        height="84"
        rx="28"
        fill="#0b5c4c"
        fillOpacity=".14"
      />
      <path d="M320 215V245M305 230H335" stroke="#0b5c4c" strokeWidth="3" />
      <path
        d="M60 340V280M42 305Q60 255 78 305M560 340V280M542 305Q560 255 578 305"
        fill="none"
        stroke="#729b8a"
        strokeWidth="8"
      />
    </svg>
  );
}
interface Props {
  src?: string | null;
  fallbackSrc?: string | null;
  alt: string;
  entityType?: "hospital" | "doctor" | "scene";
  aspectRatio?: SmartImageAspect;
  className?: string;
  wrapperClassName?: string;
  priority?: boolean;
  loading?: "eager" | "lazy";
}
export function SmartMedicalImage({
  src,
  fallbackSrc,
  alt,
  entityType = "hospital",
  aspectRatio = "auto",
  className = "",
  wrapperClassName = "",
  priority = false,
  loading,
}: Props) {
  const doctor = entityType === "doctor";
  const originals =
    entityType === "scene"
      ? [src || "/images/hero-care-hub.webp", ...(fallbackSrc ? [fallbackSrc] : [CARE_PHOTO])]
      : [providerPhoto(src, entityType)];
  const sources = [
    ...new Set(
      originals
        .filter((s): s is string => !!s)
        .flatMap((s) => (LOCAL[s] ? [LOCAL[s], s] : [s])),
    ),
  ];
  const signature = sources.join("|");
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  const current = sources[index];
  useEffect(() => {
    setIndex(0);
    setLoaded(false);
  }, [signature]);
  useEffect(() => {
    setLoaded(!!img.current?.complete && !!img.current?.naturalWidth);
  }, [current, signature]);
  const aspect = {
    "16/10": "aspect-[16/10]",
    "16/9": "aspect-video",
    "4/3": "aspect-[4/3]",
    square: "aspect-square",
    auto: "aspect-[16/10]",
  }[aspectRatio];
  return (
    <div
      role={!current ? "img" : undefined}
      aria-label={!current ? alt : undefined}
      className={
        "relative isolate overflow-hidden " + aspect + " " + wrapperClassName
      }
    >
      {doctor ? (
        <div
          role={!current ? "img" : undefined}
          aria-label={!current ? alt : undefined}
          className="absolute inset-0 flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-emerald-100/70 font-medium tracking-wide text-[#0B5C4C]"
        >
          <span className="text-[clamp(1rem,3vw,2rem)]">
            {clinicalInitials(alt)}
          </span>
        </div>
      ) : entityType === "hospital" ? (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#eef4f0] px-6 text-center text-[#476b58]"
          aria-hidden="true"
        >
          <Building2 size={40} strokeWidth={1.1} />
          <span className="max-w-xs text-base font-medium">{alt}</span>
          <span className="text-xs text-[#7b8f82]"><UiCopy value="Photo unavailable"/></span>
        </div>
      ) : (
        <Architecture />
      )}
      {current && (
        <img
          ref={img}
          key={current}
          src={current}
          alt={alt}
          loading={priority ? "eager" : loading || "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setIndex((i) => i + 1);
          }}
          className={
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-200 " +
            (loaded ? "opacity-100" : "opacity-0") +
            " " +
            className
          }
        />
      )}
    </div>
  );
}
