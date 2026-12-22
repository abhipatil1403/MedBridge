"use client";

import {UiCopy} from "@/components/ui-copy";
import { useEffect } from "react";
import Link from "@/components/workspace-link";
import {
  AlertTriangle,
  RefreshCw,
  Home,
  PhoneCall,
  Stethoscope,
} from "@/components/ui-icons";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log unexpected client-side error for observability
    console.error("Unhandled application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#FAFAF9] flex flex-col justify-center items-center py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-xl mx-auto w-full bg-white rounded-2xl p-8 border border-slate-200/80 shadow-sm text-center space-y-6">
        {/* Error Icon */}
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center mx-auto shadow-2xs">
          <AlertTriangle strokeWidth={1.35} className="w-8 h-8" />
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-2xl font-medium text-[#0B1F3A]">
            <UiCopy value="Care Coordination Desk Reconnecting"/>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
            <UiCopy value="We encountered an unexpected issue while loading this page. Your medical inquiries and clinical data remain secure in our encrypted vault."/>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white rounded-xl text-xs font-medium transition shadow-xs"
          >
            <RefreshCw strokeWidth={1.35} className="w-4 h-4" />
            <span><UiCopy value="Try Again"/></span>
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-slate-700 rounded-xl text-xs font-medium transition"
          >
            <Home strokeWidth={1.35} className="w-4 h-4" />
            <span><UiCopy value="Return Home"/></span>
          </Link>
        </div>

        {/* 24/7 Support Band */}
        <div className="pt-6 border-t border-slate-200/80 space-y-2 text-xs text-slate-500">
          <div className="flex items-center justify-center gap-2 text-slate-700 font-semibold">
            <PhoneCall strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C]" />
            <Link href="/workspace/support">
              Contact the care team through Support &amp; resolutions
            </Link>
          </div>
          <p className="text-xs text-slate-400">
            <UiCopy value="In case of an urgent acute emergency in India, please dial"/>{" "}
            <strong>112</strong> <UiCopy value="or visit the nearest emergency department immediately."/>
          </p>
        </div>
      </div>
    </div>
  );
}
