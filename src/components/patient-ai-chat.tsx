"use client";
import {
  historyKey,
  readConversations,
  saveConversation,
  welcomeMessage,
  type SavedConversation,
} from "@/lib/assistant-history";
import {
  Plus,
  History,
  Trash2,
  MessageCircle,
  ChevronLeft,
} from "lucide-react";
import { workspaceHref } from "@/lib/workspace-navigation";
import { AssistantMessage } from "@/components/assistant-message";
import { AssistantMark } from "@/components/assistant-mark";
import { ConsultBookingModal } from "@/components/consult-booking-modal";

import { useState, useRef, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "@/components/workspace-link";
import {
  Send,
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
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [conversations, setConversations] = useState<SavedConversation[]>([]);
  const historyRef = useRef<SavedConversation[]>([]);
  const restoringHistory = useRef(false);
  const [activeId, setActiveId] = useState("");
  const [storageKey, setStorageKey] = useState("");
  const [historyReady, setHistoryReady] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [storageError, setStorageError] = useState("");
  const sendController = useRef<AbortController | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [emergencyAlert, setEmergencyAlert] = useState<string | null>(null);
  const [showCoordinatorCTA, setShowCoordinatorCTA] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sentInitialPromptRef = useRef<string | null>(null);

  const quickPrompts = [
    {
      label: "Compare hospitals",
      text: "Help me compare hospitals for my treatment",
      icon: Building2,
    },
    {
      label: "Explore treatment costs",
      text: "Help me understand treatment costs in India",
      icon: Scale,
    },
    {
      label: "Find a specialist",
      text: "Help me find a specialist for a video consultation",
      icon: Video,
    },
    {
      label: "Plan my medical visa",
      text: "How do I prepare for an Indian medical visa?",
      icon: FileCheck2,
    },
  ];
  const messageArea = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const area = messageArea.current;
    if (area && messages.length > 1)
      area.scrollTo({ top: area.scrollHeight, behavior: "smooth" });
  }, [messages, emergencyAlert, showCoordinatorCTA]);
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    async function restore() {
      setHistoryReady(false);
      sendController.current?.abort();
      setStorageKey("");
      setMessages([welcomeMessage]);
      setConversations([]);
      historyRef.current = [];
      setEmergencyAlert(null);
      setShowCoordinatorCTA(false);
      try {
        const r = await fetch("/api/auth/current-user", {
          signal: controller.signal,
        });
        if (!r.ok) throw Error();
        const data = await r.json();
        if (cancelled) return;
        const key = historyKey(data.profile?.id || "guest", caseId);
        let saved: SavedConversation[] = [];
        try {
          saved = readConversations(localStorage.getItem(key));
        } catch {
          setStorageError(
            "History is unavailable in this browser. You can continue chatting.",
          );
        }
        restoringHistory.current = true;
        historyRef.current = saved;
        setConversations(saved);
        setStorageKey(key);
        setActiveId(saved[0]?.id || crypto.randomUUID());
        setMessages(saved[0]?.messages || [welcomeMessage]);
        setHistoryReady(true);
      } catch (e) {
        if (!cancelled) {
          setStorageError(
            "History could not be loaded. You can continue chatting.",
          );
          setStorageKey("");
          setActiveId(crypto.randomUUID());
          setMessages([welcomeMessage]);
          setHistoryReady(true);
        }
      }
    }
    restore();
    window.addEventListener("medbridge_auth_changed", restore);
    return () => {
      cancelled = true;
      controller.abort();
      sendController.current?.abort();
      window.removeEventListener("medbridge_auth_changed", restore);
    };
  }, [caseId]);
  useEffect(() => {
    if (!historyReady || !storageKey || !activeId) return;
    if (restoringHistory.current) {
      restoringHistory.current = false;
      return;
    }
    const next = saveConversation(historyRef.current, activeId, messages);
    historyRef.current = next;
    setConversations(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      setStorageError(
        "Your latest messages could not be saved on this browser.",
      );
    }
  }, [messages, activeId, historyReady, storageKey]);
  function newConversation() {
    if (loading) return;
    setMessages([welcomeMessage]);
    setActiveId(crypto.randomUUID());
    setInput("");
    setEmergencyAlert(null);
    setShowCoordinatorCTA(false);
    setShowHistory(false);
  }
  function removeConversation(id: string) {
    const next = historyRef.current.filter((c) => c.id !== id);
    historyRef.current = next;
    setConversations(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      setStorageError("History could not be updated.");
    }
    if (activeId === id) newConversation();
  }
  useEffect(() => {
    if (
      historyReady &&
      initialPrompt?.trim() &&
      sentInitialPromptRef.current !== initialPrompt
    ) {
      sentInitialPromptRef.current = initialPrompt;
      handleSend(initialPrompt);
    }
  }, [initialPrompt, historyReady]);

  const handleOpenSideBySideCompare = (hospitals: any[]) => {
    try {
      const compareItems = hospitals.slice(0, 4).map((h) => ({
        id: h.id,
        type: "hospital" as const,
        name: h.name,
        image_url: h.image_url || undefined,
        city: h.city,
        accreditations: Array.isArray(h.accreditations) ? h.accreditations : [],
        public_rating: h.public_rating || undefined,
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
    if (!text.trim() || loading || !historyReady) return;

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
    const controller = new AbortController();
    sendController.current = controller;
    try {
      const res = await fetch("/api/ai/chat", {
        signal: controller.signal,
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

      setMessages((prev) => [...prev, data.message]);
      if (data.emergency_triggered) {
        setEmergencyAlert(data.message.content);
      } else {
        if (data.clinical_refusal_triggered) {
          setShowCoordinatorCTA(true);
        }
      }
    } catch {
      if (controller.signal.aborted) return;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Your message could not be sent. Please try again, or request a callback from the care team.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`assistant-chat bg-white overflow-hidden flex flex-col min-h-0 ${
        isFloating ? "h-full" : "rounded-2xl border border-slate-200 h-[640px]"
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
      <div className="assistant-toolbar">
        <button
          type="button"
          onClick={newConversation}
          disabled={loading || !historyReady}
        >
          <Plus size={16} />
          New chat
        </button>
        <button
          type="button"
          onClick={() => setShowHistory(!showHistory)}
          aria-expanded={showHistory}
          disabled={loading || !historyReady}
        >
          {showHistory ? <ChevronLeft size={16} /> : <History size={16} />}
          <span>{showHistory ? "Back to chat" : "History"}</span>
          {conversations.length > 0 && (
            <span className="assistant-history-count">
              {conversations.length}
            </span>
          )}
        </button>
      </div>
      {storageError && (
        <p className="px-5 py-2 text-sm text-amber-800" role="status">
          {storageError}
        </p>
      )}
      {showHistory ? (
        <div className="assistant-history">
          <h3 className="text-xl font-medium">Your conversations</h3>
          <p className="mt-2 mb-5 text-sm text-slate-500">
            Saved on this browser, for this account{caseId ? " and case" : ""}.
          </p>
          {conversations.length ? (
            conversations.map((c) => (
              <div key={c.id} className="assistant-history-row">
                <button
                  disabled={loading}
                  onClick={() => {
                    setActiveId(c.id);
                    setMessages(c.messages);
                    setInput("");
                    setEmergencyAlert(null);
                    setShowCoordinatorCTA(false);
                    setShowHistory(false);
                  }}
                >
                  <span className="block font-medium">{c.title}</span>
                  <time className="block mt-1 text-sm text-slate-500">
                    {new Date(c.updatedAt).toLocaleDateString()}
                  </time>
                </button>
                <button
                  onClick={() => removeConversation(c.id)}
                  disabled={loading}
                  aria-label={"Delete conversation: " + c.title}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-500 py-6">
              Your conversations will appear here after your first message.
            </p>
          )}
        </div>
      ) : (
        <>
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
          <div
            ref={messageArea}
            className="assistant-messages"
            role="log"
            aria-label="Conversation"
            aria-live="polite"
          >
            {messages.length === 1 && (
              <div className="assistant-welcome">
                <div className="assistant-welcome-icon">
                  <MessageCircle size={25} strokeWidth={1.4} />
                </div>
                <p className="text-sm text-[#0B5C4C] mt-5">
                  A little clarity, before your next step.
                </p>
                <h3>
                  How can we help
                  <br />
                  you plan your care?
                </h3>
                <p>
                  Explore your options, understand costs and get ready for your
                  journey.
                </p>
                <div className="assistant-prompt-grid">
                  {quickPrompts.map(({ label, text, icon: Icon }) => (
                    <button
                      type="button"
                      key={label}
                      disabled={loading || !historyReady}
                      onClick={() => handleSend(text)}
                    >
                      <Icon size={18} strokeWidth={1.4} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages
              .filter((m): m is ChatMessage =>
                Boolean(m && m.role && m.content),
              )
              .filter((_, i) => messages.length > 1 || i > 0)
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
                          <AssistantMark size={24} />
                        )}
                      </div>

                      <div className="min-w-0 max-w-[calc(100%-36px)] flex-1 space-y-2">
                        {/* Message Bubble */}
                        <div
                          className={`p-3.5 rounded-2xl text-sm leading-7 break-words ${
                            isUser
                              ? "bg-[#0B5C4C] text-white rounded-tr-none"
                              : "bg-white text-slate-800 border border-slate-200/80/80 rounded-tl-none"
                          }`}
                        >
                          {isUser ? (
                            <div className="whitespace-pre-line">
                              {m.content}
                            </div>
                          ) : (
                            <AssistantMessage content={m.content} />
                          )}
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
                                        handleOpenSideBySideCompare(
                                          card.hospitals,
                                        )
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
                                          {card.preferred_date} ({card.timezone}
                                          )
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
                <p className="text-sm text-slate-600">
                  Request a callback to discuss your care plans.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("open_quote_modal", {
                        detail: { procedure: "Coordinator callback" },
                      }),
                    )
                  }
                  className="editorial-button"
                >
                  Request a callback
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="assistant-composer"
          >
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              aria-label="Your message"
              placeholder="Ask about your care plans…"
              maxLength={10000}
              disabled={loading || !historyReady}
            />

            <button
              type="submit"
              disabled={loading || !historyReady || !input.trim()}
              className="assistant-send"
              aria-label={loading ? "Sending message" : "Send message"}
              aria-busy={loading}
            >
              {loading ? (
                <RefreshCw
                  strokeWidth={1.35}
                  className="w-3.5 h-3.5 motion-safe:animate-spin"
                />
              ) : (
                <Send strokeWidth={1.35} className="w-3.5 h-3.5" />
              )}
            </button>
          </form>
          <p className="assistant-footer-note">
            Care planning support · Your treating team provides medical advice.
          </p>
        </>
      )}
    </div>
  );
}
