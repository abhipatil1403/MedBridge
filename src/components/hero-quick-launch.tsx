"use client";

import {UiCopy} from "@/components/ui-copy";
import Link from "@/components/workspace-link";
import {
  Bot,
  Plus as Sparkles,
  Building2,
  ArrowRight,
  HeartPulse,
  Activity,
  Brain,
  ShieldAlert,
  Baby,
  Stethoscope,
} from "@/components/ui-icons";

interface SpecialtyPill {
  name: string;
  query: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SPECIALTIES: SpecialtyPill[] = [
  {
    name: "Cardiac Bypass (CABG)",
    query: "Cost and top hospitals for CABG Heart Bypass in India",
    icon: HeartPulse,
  },
  {
    name: "Knee Replacement",
    query: "Robotic Total Knee Replacement packages and recovery time in India",
    icon: Activity,
  },
  {
    name: "Brain & Spine",
    query: "Spine fusion microsurgery and neurosurgery specialists in India",
    icon: Brain,
  },
  {
    name: "Liver Transplant",
    query:
      "Living donor liver transplant hospital packages and donor criteria in India",
    icon: ShieldAlert,
  },
  {
    name: "Oncology",
    query:
      "Comprehensive cancer treatment, immunotherapy, and surgical oncology in India",
    icon: Stethoscope,
  },
  {
    name: "IVF & Fertility",
    query:
      "IVF with ICSI package costs and success rates at accredited fertility centers in India",
    icon: Baby,
  },
];

export function HeroQuickLaunch() {
  const handleLaunchAI = (promptText?: string) => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("open_medbridge_ai", {
          detail: {
            prompt:
              promptText ||
              "Hello, I need help finding the best hospital and estimated surgical costs for my treatment in India.",
          },
        }),
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Interactive Specialty Quick-Launch Pills */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
          <Sparkles strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C]" />
          <span>Popular Clinical Pathways & AI Launch</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SPECIALTIES.map((spec) => {
            const Icon = spec.icon;
            return (
              <button
                key={spec.name}
                type="button"
                onClick={() => handleLaunchAI(spec.query)}
                className="inline-flex items-center gap-1.5 bg-white hover:bg-[#f0fdfa] border border-slate-200/80 hover:border-[#0B5C4C] text-slate-700 hover:text-[#0B5C4C] px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-2xs transition group cursor-pointer"
                title={`Ask AI Assistant about ${spec.name}`}
              >
                <Icon className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0B5C4C] transition" />
                <span>{spec.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual Hero CTAs */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => handleLaunchAI()}
          className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-6 py-3 rounded-full text-sm font-medium shadow-sm hover:shadow-sm transition-all duration-200 flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <Bot strokeWidth={1.35} className="w-4 h-4 text-emerald-200" />
          <span><UiCopy value="Talk to AI Care Assistant"/></span>
        </button>

        <Link
          href="/hospitals"
          className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/80 hover:border-gray-400 px-6 py-3 rounded-full text-sm font-medium shadow-2xs transition flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
        >
          <Building2 strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C]" />
          <span><UiCopy value="Explore 105+ Hospitals"/></span>
          <ArrowRight
            strokeWidth={1.35}
            className="w-3.5 h-3.5 text-slate-400"
          />
        </Link>
      </div>
    </div>
  );
}
