"use client";
import { workspaceHref } from "@/lib/workspace-navigation";
import { ConsultBookingModal } from "@/components/consult-booking-modal";

import { useState, useRef, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "@/components/workspace-link";
import {
  Send,
  Bot,
  AlertTriangle,
  User,
  Sparkles,
  PhoneCall,
  RefreshCw,
  CheckCircle2,
  Building2,
  Scale,
  ArrowRight,
  Video,
  FileCheck2,
  Calendar,
  MapPin,
  Star,
} from "lucide-react";
import { PriceDisplay } from "@/components/price-display";

interface AgentStep {
  label: string;
  status: "done" | "running";
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  agentSteps?: AgentStep[];
  uiCards?: any[];
}

export function PatientAIChat({
  caseId,
  isFloating,
  initialPrompt,
}: {
  caseId?: string;
  isFloating?: boolean;
  initialPrompt?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [bookingDoctor, setBookingDoctor] = useState<any>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Find hospitals, compare costs or request a specialist consultation.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [liveSteps, setLiveSteps] = useState<string[]>([]);
  const [emergencyAlert, setEmergencyAlert] = useState<string | null>(null);
  const [showCoordinatorCTA, setShowCoordinatorCTA] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sentInitialPromptRef = useRef<string | null>(null);

  const quickPrompts = [
    "Compare Cardiac hospitals in Delhi under $8,000",
    "Create triage case for Knee Replacement in Delhi ($6,500)",
    "Book video consult with Dr. Rajesh Sharma tomorrow",
    "How does Indian Medical Visa work?",
    "Connect with a Human Coordinator",
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading, liveSteps, emergencyAlert, showCoordinatorCTA]);

  useEffect(() => {
    if (
      initialPrompt &&
      initialPrompt.trim() &&
      sentInitialPromptRef.current !== initialPrompt
    ) {
      sentInitialPromptRef.current = initialPrompt;
      handleSend(initialPrompt);
    }
  }, [initialPrompt]);

  const deriveLiveStepLabels = (text: string): string[] => {
    const lower = text.toLowerCase();
    if (
      lower.includes("book") ||
      lower.includes("consult") ||
      lower.includes("dr.")
    ) {
      return [
        "Resolving Specialist Profile in Directory...",
        "Checking IMC Clause 6.1 Compliance...",
        "Booking Video Teleconsultation in Supabase...",
      ];
    }
    if (
      lower.includes("case") ||
      lower.includes("quote") ||
      lower.includes("rfq") ||
      lower.includes("triage")
    ) {
      return [
        "Searching 105 JCI/NABH Hospitals...",
        "Checking IMC Clause 6.1 Compliance...",
        "Staging Case MB-2026-XXXX & 3 Hospital RFQs...",
      ];
    }
    return [
      "Searching 105 JCI/NABH Hospitals...",
      "Checking Live Package Estimates...",
      "Checking IMC Clause 6.1 Compliance...",
    ];
  };

  const handleOpenSideBySideCompare = (hospitals: any[]) => {
    try {
      const compareItems = hospitals.slice(0, 4).map((h) => ({
        id: h.id,
        type: "hospital" as const,
        name: h.name,
        image_url: h.image_url || undefined,
        city: h.city,
        accreditations: Array.isArray(h.accreditations)
          ? h.accreditations
          : ["NABH"],
        public_rating: h.public_rating || 4.8,
      }));
      localStorage.setItem(
        "medbridge_compare_items",
        JSON.stringify(compareItems),
      );
      window.dispatchEvent(new Event("medbridge_compare_updated"));
      router.push(workspaceHref(pathname, "/compare"));
    } catch {
      router.push(workspaceHref(pathname, "/compare"));
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || loading) return;

    if (/connect with a human|human coordinator/i.test(text)) {
      window.dispatchEvent(
        new CustomEvent("open_quote_modal", {
          detail: { procedure: "Coordinator callback" },
        }),
      );
      if (!textToSend) setInput("");
      return;
    }

    const newMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
    setMessages(newMessages);
    if (!textToSend) setInput("");
    setLoading(true);

    const plannedSteps = deriveLiveStepLabels(text);
    setLiveSteps([plannedSteps[0]]);
    const stepTimer1 = setTimeout(() => {
      setLiveSteps([plannedSteps[0], plannedSteps[1]]);
    }, 750);
    const stepTimer2 = setTimeout(() => {
      setLiveSteps(plannedSteps);
    }, 1600);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          caseId,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data?.message?.content) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }

      if (data.emergency_triggered) {
        setEmergencyAlert(data.message.content);
      } else {
        setMessages((prev) => [...prev, data.message]);
        if (data.clinical_refusal_triggered) {
          setShowCoordinatorCTA(true);
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I apologize, but I encountered a network glitch while executing that workflow. Please try again or connect directly with our coordination team.",
        },
      ]);
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setLiveSteps([]);
      setLoading(false);
    }
  };

  return (
    <div
      className={`bg-white overflow-hidden flex flex-col ${
        isFloating
          ? "h-full"
          : "rounded-xl border border-slate-200/80 h-[540px]"
      }`}
    >
      {bookingDoctor && (
        <ConsultBookingModal
          isOpen
          onClose={() => setBookingDoctor(null)}
          consultType="video"
          doctor={bookingDoctor}
        />
      )}
      {/* Chat Header (Only show if not inside floating wrapper) */}
      {!isFloating && (
        <div className="bg-[#0B1F3A] px-4 py-3 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0B5C4C] flex items-center justify-center text-white">
              <Bot strokeWidth={1.35} className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-xs">
                  MedBridge Action AI Agent
                </h3>
                <span className="bg-[#0B5C4C]/30 text-emerald-300 text-xs px-2 py-0.5 rounded-md font-semibold">
                  Live Tool-Calling
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Hospital Compare · Triage Case · Video Consult
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setEmergencyAlert(null);
              setShowCoordinatorCTA(false);
              setMessages([
                {
                  role: "assistant",
                  content:
                    "Agent session reset. How can I assist your medical travel plan today?",
                },
              ]);
            }}
            className="text-slate-400 hover:text-white text-xs flex items-center gap-1 transition p-1"
            title="Reset Chat"
          >
            <RefreshCw strokeWidth={1.35} className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      )}

      {/* Emergency Alert Banner */}
      {emergencyAlert && (
        <div className="bg-[#fcdede] text-[#dc3545] border-b-2 border-[#dc3545] p-3 transition-all">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              strokeWidth={1.35}
              className="w-5 h-5 flex-shrink-0 mt-0.5"
            />
            <div className="space-y-1.5 text-xs font-medium">
              <div className="font-medium uppercase tracking-wider text-xs">
                Emergency Alert
              </div>
              <div className="whitespace-pre-line leading-relaxed text-xs">
                {emergencyAlert}
              </div>
              <div className="pt-1 flex flex-wrap gap-2">
                <a
                  href="tel:112"
                  className="bg-[#dc3545] text-white px-2.5 py-1 rounded-md font-medium text-xs flex items-center gap-1 hover:bg-red-700 transition"
                >
                  <PhoneCall strokeWidth={1.35} className="w-3 h-3" />
                  <span>Call Emergency 112 (India)</span>
                </a>
                <button
                  type="button"
                  onClick={() => setEmergencyAlert(null)}
                  className="bg-white text-slate-700 border border-slate-200/80 px-2 py-1 rounded-md text-xs font-medium"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#FAFAF9]">
        {messages
          .filter((m): m is ChatMessage => Boolean(m && m.role && m.content))
          .map((m, idx) => {
            const isUser = m.role === "user";
            return (
              <div key={idx} className="space-y-2">
                <div
                  className={`flex items-start gap-2 ${isUser ? "flex-row-reverse" : "flex-row"}`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-semibold ${
                      isUser
                        ? "bg-gray-800 text-white"
                        : "bg-[#0B5C4C] text-white"
                    }`}
                  >
                    {isUser ? (
                      <User strokeWidth={1.35} className="w-3.5 h-3.5" />
                    ) : (
                      <Bot strokeWidth={1.35} className="w-3.5 h-3.5" />
                    )}
                  </div>

                  <div className={`max-w-[88%] space-y-2`}>
                    {/* Completed Agent Execution Step Badges */}
                    {!isUser && m.agentSteps && m.agentSteps.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {m.agentSteps.map((step, sIdx) => (
                          <span
                            key={sIdx}
                            className="inline-flex items-center gap-1 bg-[#FAFAF9] border border-[#0B5C4C]/30 text-[#0B5C4C] text-xs font-medium px-2 py-0.5 rounded-full"
                          >
                            <CheckCircle2
                              strokeWidth={1.35}
                              className="w-2.5 h-2.5"
                            />
                            <span>{step.label}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Message Bubble */}
                    <div
                      className={`p-3 rounded-2xl text-xs leading-relaxed ${
                        isUser
                          ? "bg-[#0B5C4C] text-white rounded-tr-none"
                          : "bg-white text-slate-800 border border-slate-200/80/80 rounded-tl-none"
                      }`}
                    >
                      <div className="whitespace-pre-line">{m.content}</div>
                    </div>

                    {/* Action UI Cards Returned by Groq Tool Calling */}
                    {!isUser && m.uiCards && m.uiCards.length > 0 && (
                      <div className="space-y-2">
                        {m.uiCards.map((card, cIdx) => {
                          if (card.type === "intake_required")
                            return (
                              <button
                                key={cIdx}
                                onClick={() => {
                                  if (card.doctor)
                                    setBookingDoctor(card.doctor);
                                  else
                                    window.dispatchEvent(
                                      new CustomEvent("open_quote_modal", {
                                        detail: {
                                          procedure: card.procedure,
                                          specialty: card.specialty,
                                        },
                                      }),
                                    );
                                }}
                                className="rounded-full bg-[#0B5C4C] px-5 py-3 text-sm text-white"
                              >
                                Add contact details &amp; create case
                              </button>
                            );
                          if (
                            card.type === "hospital_comparison" &&
                            Array.isArray(card.hospitals)
                          ) {
                            return (
                              <div
                                key={cIdx}
                                className="bg-white border border-[#0B5C4C]/30 rounded-2xl p-3 space-y-2.5"
                              >
                                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                                  <div className="flex items-center gap-1.5">
                                    <Building2
                                      strokeWidth={1.35}
                                      className="w-3.5 h-3.5 text-[#0B5C4C]"
                                    />
                                    <span className="font-medium text-xs text-[#0B1F3A]">
                                      Accredited Hospital Matches (
                                      {card.hospitals.length})
                                    </span>
                                  </div>
                                  <span className="text-xs font-medium uppercase text-[#0B5C4C] bg-[#FAFAF9] px-2 py-0.5 rounded-full">
                                    IMC Compliant
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  {card.hospitals.map((h: any) => (
                                    <div
                                      key={h.id}
                                      className="p-2.5 flex items-center justify-between gap-2 border-t border-slate-200/80"
                                    >
                                      <div className="min-w-0">
                                        <div className="font-medium text-xs text-slate-900 truncate">
                                          {h.name}
                                        </div>
                                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                                          <span className="flex items-center gap-0.5">
                                            <MapPin
                                              strokeWidth={1.35}
                                              className="w-2.5 h-2.5"
                                            />
                                            {h.city}
                                          </span>
                                          <span>•</span>
                                          <span className="text-emerald-700 font-semibold">
                                            {h.accreditations
                                              ?.slice(0, 2)
                                              .join("/")}
                                          </span>
                                          {h.public_rating && (
                                            <>
                                              <span>•</span>
                                              <span className="flex items-center gap-0.5 text-amber-600 font-medium">
                                                <Star
                                                  strokeWidth={1.35}
                                                  className="w-2.5 h-2.5 fill-amber-500"
                                                />
                                                {h.public_rating}
                                              </span>
                                            </>
                                          )}
                                        </div>
                                      </div>

                                      <div className="text-right shrink-0">
                                        <PriceDisplay
                                          amountUsd={h.min_cost_usd}
                                          maxAmountUsd={h.max_cost_usd}
                                          size="xs"
                                          className="text-[#0B5C4C]"
                                        />
                                        <div className="text-xs text-slate-400">
                                          ~{h.stay_days || 6}d stay
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenSideBySideCompare(card.hospitals)
                                  }
                                  className="w-full bg-[#0B5C4C] hover:bg-[#094A3D] text-white py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
                                >
                                  <Scale
                                    strokeWidth={1.35}
                                    className="w-3.5 h-3.5"
                                  />
                                  <span>Open Side-by-Side Compare</span>
                                  <ArrowRight
                                    strokeWidth={1.35}
                                    className="w-3.5 h-3.5"
                                  />
                                </button>
                              </div>
                            );
                          }

                          if (card.type === "triage_case_created") {
                            return (
                              <div
                                key={cIdx}
                                className="bg-white border border-slate-200/80 rounded-2xl p-3 space-y-2.5"
                              >
                                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                                  <div className="flex items-center gap-1.5">
                                    <FileCheck2
                                      strokeWidth={1.35}
                                      className="w-4 h-4 text-[#0B5C4C]"
                                    />
                                    <span className="font-medium text-xs text-[#0B1F3A]">
                                      Case {card.case_number} Created
                                    </span>
                                  </div>
                                  <span className="bg-emerald-100 text-emerald-800 text-xs font-medium px-2 py-0.5 rounded-full">
                                    3 RFQs Pre-Staged
                                  </span>
                                </div>

                                <div className="text-xs text-slate-600 space-y-1">
                                  <div>
                                    <span className="text-slate-400">
                                      Specialty:
                                    </span>{" "}
                                    <strong className="text-slate-900">
                                      {card.specialty}
                                    </strong>{" "}
                                    · {card.city}
                                  </div>
                                  <div>
                                    <span className="text-slate-400">
                                      Staged Hospitals:
                                    </span>{" "}
                                    <span className="font-medium text-slate-800">
                                      {card.staged_hospitals
                                        ?.map((h: any) => h.name)
                                        .join(", ")}
                                    </span>
                                  </div>
                                </div>

                                <Link
                                  href={`/patient/cases/${card.case_id}`}
                                  className="w-full bg-[#0B1F3A] hover:bg-[#1b2e4b] text-white py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition"
                                >
                                  <span>Open My Case Portal</span>
                                  <ArrowRight
                                    strokeWidth={1.35}
                                    className="w-3.5 h-3.5"
                                  />
                                </Link>
                              </div>
                            );
                          }

                          if (card.type === "teleconsult_booked") {
                            return (
                              <div
                                key={cIdx}
                                className="bg-white border border-slate-200/80 rounded-2xl p-3 space-y-2.5"
                              >
                                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                                  <div className="flex items-center gap-1.5">
                                    <Video
                                      strokeWidth={1.35}
                                      className="w-4 h-4 text-[#0B5C4C]"
                                    />
                                    <span className="font-medium text-xs text-[#0B1F3A]">
                                      Video Teleconsult Requested
                                    </span>
                                  </div>
                                  <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-0.5 rounded-full uppercase">
                                    {card.case_number}
                                  </span>
                                </div>

                                <div className="p-2.5 space-y-1 text-xs border-t border-slate-200/80">
                                  <div className="font-medium text-slate-900">
                                    {card.doctor_name}
                                  </div>
                                  <div className="text-slate-600">
                                    {card.specialty} · {card.hospital_name}
                                  </div>
                                  <div className="flex items-center justify-between pt-1 text-xs">
                                    <span className="flex items-center gap-1 text-slate-700 font-medium">
                                      <Calendar
                                        strokeWidth={1.35}
                                        className="w-3 h-3 text-[#0B5C4C]"
                                      />
                                      {card.preferred_date} ({card.timezone})
                                    </span>
                                    <PriceDisplay
                                      amountUsd={card.fee_usd}
                                      size="xs"
                                      className="text-[#0B5C4C]"
                                    />
                                  </div>
                                </div>

                                <Link
                                  href={`/patient/cases/${card.case_id}`}
                                  className="w-full bg-[#0B5C4C] hover:bg-[#094A3D] text-white py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition"
                                >
                                  <span>Open Case & Video Portal</span>
                                  <ArrowRight
                                    strokeWidth={1.35}
                                    className="w-3.5 h-3.5"
                                  />
                                </Link>
                              </div>
                            );
                          }

                          return null;
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

        {/* Real-Time Agent Step Badges while tools execute */}
        {loading && (
          <div className="bg-white p-3 rounded-2xl border border-[#0B5C4C]/30 space-y-1.5 max-w-[90%]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#0B1F3A]">
              <RefreshCw
                strokeWidth={1.35}
                className="w-3.5 h-3.5 animate-spin text-[#0B5C4C]"
              />
              <span>AI Agent Executing Workflows...</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {liveSteps.map((step, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 bg-[#FAFAF9] border border-[#0B5C4C]/30 text-[#0B5C4C] text-xs font-semibold px-2 py-0.5 rounded-full animate-pulse"
                >
                  <Sparkles strokeWidth={1.35} className="w-2.5 h-2.5" />
                  <span>{step}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Human Coordinator Referral CTA */}
        {showCoordinatorCTA && (
          <div className="p-3 flex flex-col gap-2 border-t border-slate-200/80">
            <div className="flex items-center gap-2">
              <CheckCircle2
                strokeWidth={1.35}
                className="w-4 h-4 text-[#0B5C4C]"
              />
              <h5 className="font-medium text-xs text-slate-900">
                Connect with Care Coordinator
              </h5>
            </div>
            <p className="text-xs text-slate-600">
              Priya Sharma is on standby to evaluate your scans.
            </p>
            <a
              href="https://wa.me/919811122222?text=Hello%20MedBridge%20Team%2C%20I%20would%20like%20a%20clinical%20evaluation%20for%20my%20case."
              target="_blank"
              rel="noreferrer"
              className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <PhoneCall strokeWidth={1.35} className="w-3 h-3" />
              <span>WhatsApp Coordinator</span>
            </a>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Bar */}
      <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200/80 flex gap-1.5 overflow-x-auto no-scrollbar">
        {quickPrompts.map((prompt, i) => (
          <button
            key={i}
            onClick={() => handleSend(prompt)}
            className="flex-shrink-0 text-xs bg-white border border-slate-200/80 hover:border-[#0B5C4C] hover:text-[#0B5C4C] text-slate-700 px-2 py-0.5 rounded-full transition flex items-center gap-1 font-medium cursor-pointer"
          >
            <Sparkles
              strokeWidth={1.35}
              className="w-2.5 h-2.5 text-[#0B5C4C]"
            />
            <span>{prompt}</span>
          </button>
        ))}
      </div>

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-2.5 bg-white border-t border-slate-200/80 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask to compare hospitals, start a case, or book a consult..."
          className="flex-1 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B5C4C] transition"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-[#0B5C4C] hover:bg-[#094A3D] disabled:opacity-50 text-white p-2 rounded-xl transition flex items-center justify-center shadow cursor-pointer"
          aria-label="Send message"
        >
          <Send strokeWidth={1.35} className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
