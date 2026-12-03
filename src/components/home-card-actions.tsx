'use client';

import { useState, useEffect } from 'react';
import { Scale, Send } from 'lucide-react';
import { CompareItem } from './compare-tray';

export function HomeCardActions({
  id,
  type,
  name,
  city,
  specialty,
  accreditations,
  publicRating,
  imageUrl,
}: {
  id: string;
  type: 'hospital' | 'doctor';
  name: string;
  city?: string;
  specialty?: string;
  accreditations?: string[];
  publicRating?: number | null;
  imageUrl?: string | null;
}) {
  const [inCompare, setInCompare] = useState(false);

  useEffect(() => {
    const sync = () => {
      try {
        const stored = localStorage.getItem('medbridge_compare_items');
        const arr: CompareItem[] = stored ? JSON.parse(stored) : [];
        setInCompare(arr.some((item) => item.id === id));
      } catch {
        setInCompare(false);
      }
    };
    sync();
    window.addEventListener('medbridge_compare_updated', sync);
    return () => window.removeEventListener('medbridge_compare_updated', sync);
  }, [id]);

  const handleToggleCompare = () => {
    try {
      const stored = localStorage.getItem('medbridge_compare_items');
      let arr: CompareItem[] = stored ? JSON.parse(stored) : [];
      if (arr.some((item) => item.id === id)) {
        arr = arr.filter((item) => item.id !== id);
      } else {
        if (arr.length >= 4) {
          arr = arr.slice(1);
        }
        arr.push({
          id,
          type,
          name,
          city,
          specialty,
          accreditations,
          public_rating: publicRating || undefined,
          image_url: imageUrl || undefined,
        });
      }
      localStorage.setItem('medbridge_compare_items', JSON.stringify(arr));
      window.dispatchEvent(new Event('medbridge_compare_updated'));
    } catch {
      // Ignore storage error
    }
  };

  const handleRequestQuote = () => {
    window.dispatchEvent(
      new CustomEvent('open_quote_modal', {
        detail: {
          hospitalName: type === 'hospital' ? name : undefined,
          doctorName: type === 'doctor' ? name : undefined,
          specialty: specialty || undefined,
        },
      })
    );
  };

  return (
    <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100">
      <button
        type="button"
        onClick={handleToggleCompare}
        className={`py-1.5 px-2.5 rounded-lg text-[11px] font-semibold border flex items-center justify-center gap-1 transition cursor-pointer ${
          inCompare
            ? 'bg-[#0B5C4C]/10 border-[#0B5C4C]/40 text-[#0B5C4C]'
            : 'bg-[#FAFAF9] border-slate-200/80 text-slate-700 hover:border-[#0B5C4C]'
        }`}
      >
        <Scale strokeWidth={1.35} className="w-3.5 h-3.5" />
        <span>{inCompare ? 'In Compare' : 'Compare'}</span>
      </button>

      <button
        type="button"
        onClick={handleRequestQuote}
        className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[#0B5C4C] hover:bg-[#14826D] text-white flex items-center justify-center gap-1 transition cursor-pointer"
      >
        <Send strokeWidth={1.35} className="w-3.5 h-3.5" />
        <span>Request Quote</span>
      </button>
    </div>
  );
}
