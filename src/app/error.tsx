'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw, Home, PhoneCall, Stethoscope } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log unexpected client-side error for observability
    console.error('Unhandled application error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#f8faf9] flex flex-col justify-center items-center py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-xl mx-auto w-full bg-white rounded-3xl p-8 border border-gray-200 shadow-sm text-center space-y-6">
        {/* Error Icon */}
        <div className="w-16 h-16 rounded-3xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center mx-auto shadow-2xs">
          <AlertTriangle className="w-8 h-8" />
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-[#0f1b2d]">
            Care Coordination Desk Reconnecting
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-md mx-auto">
            We encountered an unexpected issue while loading this page. Your medical inquiries and clinical data remain secure in our encrypted vault.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2f7b62] hover:bg-[#266450] text-white rounded-xl text-xs font-bold transition shadow-xs"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition"
          >
            <Home className="w-4 h-4" />
            <span>Return Home</span>
          </Link>
        </div>

        {/* 24/7 Support Band */}
        <div className="pt-6 border-t border-gray-100 space-y-2 text-xs text-gray-500">
          <div className="flex items-center justify-center gap-2 text-gray-700 font-semibold">
            <PhoneCall className="w-4 h-4 text-[#2f7b62]" />
            <span>24/7 International Care Desk: +91 11 4084 4500</span>
          </div>
          <p className="text-[11px] text-gray-400">
            In case of an urgent acute emergency in India, please dial <strong>112</strong> or visit the nearest emergency department immediately.
          </p>
        </div>
      </div>
    </div>
  );
}
