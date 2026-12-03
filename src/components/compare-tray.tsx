'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, X, Scale } from 'lucide-react';

export interface CompareItem {
  id: string;
  type: 'hospital' | 'doctor';
  name: string;
  image_url?: string;
  city?: string;
  specialty?: string;
  accreditations?: string[];
  public_rating?: number;
}

export function CompareTray() {
  const [items, setItems] = useState<CompareItem[]>([]);
  const [isOpen, setIsOpen] = useState(true);

  const loadItems = () => {
    try {
      const stored = localStorage.getItem('medbridge_compare_items');
      if (stored) {
        setItems(JSON.parse(stored));
      } else {
        setItems([]);
      }
    } catch {
      setItems([]);
    }
  };

  useEffect(() => {
    loadItems();
    window.addEventListener('storage', loadItems);
    window.addEventListener('medbridge_compare_updated', loadItems);
    return () => {
      window.removeEventListener('storage', loadItems);
      window.removeEventListener('medbridge_compare_updated', loadItems);
    };
  }, []);

  const removeItem = (id: string) => {
    const updated = items.filter((item) => item.id !== id);
    setItems(updated);
    localStorage.setItem('medbridge_compare_items', JSON.stringify(updated));
    window.dispatchEvent(new Event('medbridge_compare_updated'));
  };

  const clearAll = () => {
    setItems([]);
    localStorage.removeItem('medbridge_compare_items');
    window.dispatchEvent(new Event('medbridge_compare_updated'));
  };

  const pathname = usePathname();
  const isPortalRoute =
    pathname.startsWith('/patient') ||
    pathname.startsWith('/ops') ||
    pathname.startsWith('/provider') ||
    pathname.startsWith('/compliance') ||
    pathname.startsWith('/partner') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/portal');

  if (isPortalRoute || items.length === 0) return null;

  return (
    <div className="fixed bottom-20 right-4 left-4 md:left-auto md:w-[580px] z-40 bg-white border-2 border-[#2f7b62] rounded-2xl shadow-2xl p-3.5 transition-all animate-in slide-in-from-bottom duration-300">
      <div className="flex items-center justify-between pb-2 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-[#f0fdfa] text-[#2f7b62] flex items-center justify-center font-bold">
            <Scale className="w-3.5 h-3.5" />
          </div>
          <div>
            <h4 className="font-bold text-xs text-[#0f1b2d]">
              Side-by-Side Comparison ({items.length}/4)
            </h4>
            <p className="text-[10px] text-gray-500">Unbiased clinical accreditation metric comparison</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearAll}
            className="text-[11px] text-gray-400 hover:text-red-500 transition px-1.5"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="text-[11px] text-gray-500 hover:text-gray-800 px-1 font-semibold"
            title="Toggle Tray"
          >
            {isOpen ? 'Minimize' : 'Expand'}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="mt-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2.5">
            {items.map((item) => (
              <div
                key={item.id}
                className="relative bg-[#f4f8f7] p-2 rounded-xl border border-gray-200 flex flex-col justify-between text-xs"
              >
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="absolute -top-1.5 -right-1.5 bg-gray-700 text-white hover:bg-red-500 rounded-full w-4 h-4 flex items-center justify-center transition shadow"
                  aria-label="Remove"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
                <span className="text-[9px] uppercase font-bold text-[#2f7b62]">
                  {item.type}
                </span>
                <p className="font-semibold text-gray-900 line-clamp-1 mt-0.5 text-[11px]">{item.name}</p>
                <p className="text-[10px] text-gray-500 line-clamp-1">
                  {item.city || item.specialty || 'India'}
                </p>
              </div>
            ))}

            {Array.from({ length: 4 - items.length }).map((_, i) => (
              <div
                key={i}
                className="border border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center p-2 text-center text-gray-400 text-[10px]"
              >
                <span>+ Add item</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-gray-100">
            <span className="text-[10px] text-gray-500">
              Commercial Firewall Active · Zero sponsored bias
            </span>
            <Link
              href="/compare"
              className="bg-[#2f7b62] hover:bg-[#266450] text-white px-3.5 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition shadow"
            >
              <span>Compare Now ({items.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
