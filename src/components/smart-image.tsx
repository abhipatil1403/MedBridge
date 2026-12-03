'use client';

import { useState, useEffect } from 'react';
import { Building2, Stethoscope } from 'lucide-react';

export type SmartImageAspect = '16/10' | '16/9' | '4/3' | 'square' | 'auto';

export function SmartMedicalImage({
  src,
  fallbackSrc,
  alt,
  entityType = 'hospital',
  aspectRatio = 'auto',
  className = '',
  wrapperClassName = '',
  priority = false,
}: {
  src?: string | null;
  fallbackSrc?: string | null;
  alt: string;
  entityType?: 'hospital' | 'doctor' | 'scene';
  aspectRatio?: SmartImageAspect;
  className?: string;
  wrapperClassName?: string;
  priority?: boolean;
}) {
  const defaultLocalFallback =
    entityType === 'doctor'
      ? '/images/teleconsult-doctor.jpg'
      : entityType === 'scene'
      ? '/images/hero-care-hub.jpg'
      : '/images/hospital-atrium.jpg';

  const resolvedFallback = fallbackSrc || defaultLocalFallback;
  const [imgSrc, setImgSrc] = useState<string>(src || resolvedFallback);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setImgSrc(src || resolvedFallback);
    setFailed(false);
    setLoaded(false);
  }, [src, resolvedFallback]);

  const aspectClass: Record<SmartImageAspect, string> = {
    '16/10': 'aspect-[16/10]',
    '16/9': 'aspect-video',
    '4/3': 'aspect-[4/3]',
    square: 'aspect-square',
    auto: '',
  };

  if (failed) {
    const initials =
      alt
        .replace(/^Dr\.?\s+/i, '')
        .split(' ')
        .map((w) => w[0])
        .filter(Boolean)
        .slice(0, 2)
        .join('')
        .toUpperCase() || 'MB';

    const isHospital =
      entityType === 'hospital' ||
      alt.toLowerCase().includes('hospital') ||
      alt.toLowerCase().includes('institute') ||
      alt.toLowerCase().includes('center');

    return (
      <div
        className={`relative overflow-hidden bg-[#FAFAF9] ring-1 ring-slate-900/10 flex flex-col items-center justify-center text-center select-none ${aspectClass[aspectRatio]} ${wrapperClassName} ${className}`}
        title={alt}
      >
        <div className="flex flex-col items-center justify-center gap-1 p-2">
          {isHospital ? (
            <Building2 strokeWidth={1.35} className="w-5 h-5 text-[#0B5C4C]" />
          ) : (
            <Stethoscope strokeWidth={1.35} className="w-5 h-5 text-[#0B5C4C]" />
          )}
          <span className="font-bold text-[11px] text-[#0B1F3A] tracking-wider leading-none">
            {initials}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-slate-100 ring-1 ring-slate-900/10 ${aspectClass[aspectRatio]} ${wrapperClassName}`}
    >
      {!loaded && (
        <div className="absolute inset-0 bg-gradient-to-r from-slate-100 via-[#FAFAF9] to-slate-100 animate-pulse" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imgSrc}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (imgSrc !== resolvedFallback && resolvedFallback) {
            setImgSrc(resolvedFallback);
          } else {
            setFailed(true);
          }
        }}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
      />
    </div>
  );
}
