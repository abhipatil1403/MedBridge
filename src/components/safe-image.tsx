'use client';

import { useState, useEffect } from 'react';
import { Building2, Stethoscope, User } from 'lucide-react';

export function SafeImage({
  src,
  fallbackSrc,
  alt,
  className,
}: {
  src?: string | null;
  fallbackSrc: string;
  alt: string;
  className?: string;
}) {
  const [imgSrc, setImgSrc] = useState(src || fallbackSrc);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setImgSrc(src || fallbackSrc);
    setFailed(false);
  }, [src, fallbackSrc]);

  if (failed) {
    // Generate initials from alt text
    const initials = alt
      .replace(/^Dr\.\s*/i, '')
      .split(' ')
      .map((w) => w[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'MB';

    const isHospital =
      alt.toLowerCase().includes('hospital') ||
      alt.toLowerCase().includes('clinic') ||
      alt.toLowerCase().includes('center') ||
      alt.toLowerCase().includes('institute') ||
      alt.toLowerCase().includes('delhi') ||
      alt.toLowerCase().includes('mumbai') ||
      alt.toLowerCase().includes('chennai') ||
      alt.toLowerCase().includes('hyderabad') ||
      alt.toLowerCase().includes('bangalore') ||
      alt.toLowerCase().includes('gurgaon');

    return (
      <div
        className={`bg-gradient-to-br from-[#f0fdfa] to-emerald-100/70 border border-emerald-200/60 flex flex-col items-center justify-center text-center p-2 select-none overflow-hidden ${className || ''}`}
        title={alt}
      >
        {isHospital ? (
          <Building2 className="w-6 h-6 text-[#2f7b62] mb-1 opacity-80" />
        ) : (
          <Stethoscope className="w-6 h-6 text-[#2f7b62] mb-1 opacity-80" />
        )}
        <span className="font-black text-xs text-[#2f7b62] tracking-wider leading-none">
          {initials}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imgSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (imgSrc !== fallbackSrc && fallbackSrc) {
          setImgSrc(fallbackSrc);
        } else {
          setFailed(true);
        }
      }}
      loading="lazy"
    />
  );
}
