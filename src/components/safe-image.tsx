"use client";

import { SmartMedicalImage } from "./smart-image";

export function SafeImage({
  src,
  fallbackSrc,
  alt,
  className,
}: {
  src?: string | null;
  fallbackSrc?: string;
  alt: string;
  className?: string;
}) {
  const isDoctor =
    alt.toLowerCase().startsWith("dr") ||
    fallbackSrc?.includes("doctor") ||
    fallbackSrc?.includes("photo-1622253692010") ||
    false;

  return (
    <SmartMedicalImage
      src={src}
      fallbackSrc={fallbackSrc}
      alt={alt}
      entityType={isDoctor ? "doctor" : "hospital"}
      wrapperClassName={className}
      className={className}
    />
  );
}
