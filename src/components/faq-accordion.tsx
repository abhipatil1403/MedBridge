"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle } from "@/components/ui-icons";

interface FaqItem {
  q: string;
  a: string;
}

const FAQS: FaqItem[] = [
  {
    q: "How does the Indian Medical Visa (e-Med Visa) process work?",
    a: "Once your treatment quote is confirmed, the accredited hospital generates an official Medical Visa Invitation Letter on hospital letterhead with the patient and companion passport details. This is submitted to indianvisaonline.gov.in and is usually granted within 48 to 72 hours.",
  },
  {
    q: "Are the treatment prices displayed on MedBridge binding?",
    a: "Initial prices displayed on MedBridge are indicative benchmark ranges derived from verified hospital datasets. A final binding quote is issued directly by the accredited hospital after clinical review of your diagnostic scans and laboratory reports.",
  },
  {
    q: "Can family members or companions accompany me?",
    a: "Yes. Indian immigration allows up to two Medical Attendants (e-Medical Attendant Visa) to accompany every patient. MedBridge coordinates guest rooms or nearby partner hotel suites for accompanying relatives.",
  },
  {
    q: "How are doctor ratings and rankings calculated?",
    a: "Under our verified clinical standards, doctor and hospital listings are ranked strictly and solely by verified clinical accreditations (JCI/NABH), verified years of experience, and objective patient satisfaction metrics under our IMC Clause 6.1 Commercial Neutrality Firewall with zero sponsored placements.",
  },
];

export function FaqAccordion() {
  // All FAQ items collapsed by default per user requirement
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="w-full space-y-3">
      {FAQS.map((faq, i) => {
        const isOpen = openIndex === i;
        return (
          <div
            key={i}
            className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden transition-all duration-200 shadow-2xs hover:border-[#0B5C4C]/40"
          >
            <button
              type="button"
              onClick={() => toggle(i)}
              className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left font-medium text-sm text-slate-900 hover:text-[#0B5C4C] transition cursor-pointer"
              aria-expanded={isOpen}
            >
              <div className="flex items-center gap-2.5">
                <HelpCircle
                  strokeWidth={1.35}
                  className="w-4 h-4 text-[#0B5C4C] shrink-0"
                />
                <span>{faq.q}</span>
              </div>
              <ChevronDown
                size={14}
                aria-hidden="true"
                className={`text-slate-400 shrink-0 transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-[#0B5C4C]" : ""
                }`}
              />
            </button>

            {isOpen && (
              <div className="px-5 pb-5 pt-0 text-xs text-slate-600 leading-relaxed pl-11 border-t border-gray-50 animate-in fade-in duration-150">
                <p className="pt-2">{faq.a}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
