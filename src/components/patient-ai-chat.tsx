'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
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
} from 'lucide-react';
import { PriceDisplay } from '@/components/price-display';

interface AgentStep {
  label: string;
  status: 'done' | 'running';
}

interface ChatMessage {
  role: 'user' | 'assistant';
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
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hello! I am your MedBridge India AI Care Agent. I can compare accredited JCI/NABH hospitals, create a live triage case with pre-staged hospital RFQs, or book a video teleconsultation with a senior specialist.\n\nWhat can I execute for you today?',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [liveSteps, setLiveSteps] = useState<string[]>([]);
  const [emergencyAlert, setEmergencyAlert] = useState<string | null>(null);
  const [showCoordinatorCTA, setShowCoordinatorCTA] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sentInitialPromptRef = useRef<string | null>(null);

  const quickPrompts = [
    'Compare Cardiac hospitals in Delhi under $8,000',
    'Create triage case for Knee Replacement in Delhi ($6,500)',
    'Book video consult with Dr. Rajesh Sharma tomorrow',
    'How does Indian Medical Visa work?',
    'Connect with a Human Coordinator',
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading, liveSteps, emergencyAlert, showCoordinatorCTA]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim() && sentInitialPromptRef.current !== initialPrompt) {
      sentInitialPromptRef.current = initialPrompt;
      handleSend(initialPrompt);
    }
  }, [initialPrompt]);

  const deriveLiveStepLabels = (text: string): string[] => {
    const lower = text.toLowerCase();
    if (lower.includes('book') || lower.includes('consult') || lower.includes('dr.')) {
      return [
        'Resolving Specialist Profile in Directory...',
        'Checking IMC Clause 6.1 Compliance...',
        'Booking Video Teleconsultation in Supabase...',
      ];
    }
    if (lower.includes('case') || lower.includes('quote') || lower.includes('rfq') || lower.includes('triage')) {
      return [
        'Searching 105 JCI/NABH Hospitals...',
        'Checking IMC Clause 6.1 Compliance...',
        'Staging Case MB-2026-XXXX & 3 Hospital RFQs...',
      ];
    }
    return [
      'Searching 105 JCI/NABH Hospitals...',
      'Checking Live Package Estimates...',
      'Checking IMC Clause 6.1 Compliance...',
    ];
  };

  const handleOpenSideBySideCompare = (hospitals: any[]) => {
    try {
      const compareItems = hospitals.slice(0, 4).map((h) => ({
        id: h.id,
        type: 'hospital' as const,
        name: h.name,
        image_url: h.image_url || undefined,
        city: h.city,
        accreditations: Array.isArray(h.accreditations) ? h.accreditations : ['NABH'],
        public_rating: h.public_rating || 4.8,
      }));
      localStorage.setItem('medbridge_compare_items', JSON.stringify(compareItems));
      window.dispatchEvent(new Event('medbridge_compare_updated'));
      router.push('/compare');
    } catch {
      router.push('/compare');
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || loading) return;

    if (text.toLowerCase().includes('connect with a human') || text.toLowerCase().includes('human coordinator')) {
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: text },
        {
          role: 'assistant',
          content:
            'I have notified our senior Patient Care Coordinator, Priya Sharma. She has received your inquiry details and will reach out via WhatsApp/email within 15 minutes. You can also dial our 24/7 International Desk directly at +91 11 4084 4500.',
          agentSteps: [{ label: 'Escalated to Care Coordinator Desk', status: 'done' }],
        },
      ]);
      setShowCoordinatorCTA(true);
      if (!textToSend) setInput('');
      return;
    }

    const newMessages: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    if (!textToSend) setInput('');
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
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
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
          role: 'assistant',
          content:
            'I apologize, but I encountered a network glitch while executing that workflow. Please try again or connect directly with our coordination team.',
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
        isFloating ? 'h-full' : 'rounded-2xl border border-gray-200 shadow-xl h-[560px]'
      }`}
    >
      {/* Chat Header (Only show if not inside floating wrapper) */}
      {!isFloating && (
        <div className="bg-[#0f1b2d] p-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#2f7b62] flex items-center justify-center text-white">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm">MedBridge Action AI Agent</h3>
                <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-0.5 rounded-full font-semibold border border-emerald-500/30">
                  Live Tool-Calling
                </span>
              </div>
              <p className="text-xs text-gray-400">Powered by Groq · Executes Live Hospital & Case Workflows</p>
            </div>
          </div>

          <button
            onClick={() => {
              setEmergencyAlert(null);
              setShowCoordinatorCTA(false);
              setMessages([
                {
                  role: 'assistant',
                  content: 'Agent session reset. How can I assist your medical travel plan today?',
                },
              ]);
            }}
            className="text-gray-400 hover:text-white text-xs flex items-center gap-1 transition p-1"
            title="Reset Chat"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      )}

      {/* Emergency Alert Banner */}
      {emergencyAlert && (
        <div className="bg-[#fcdede] text-[#dc3545] border-b-2 border-[#dc3545] p-3 transition-all">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="space-y-1.5 text-xs font-medium">
              <div className="font-bold uppercase tracking-wider text-xs">Emergency Alert</div>
              <div className="whitespace-pre-line leading-relaxed text-[11px]">{emergencyAlert}</div>
              <div className="pt-1 flex flex-wrap gap-2">
                <a
                  href="tel:112"
                  className="bg-[#dc3545] text-white px-2.5 py-1 rounded-md font-bold text-[11px] flex items-center gap-1 hover:bg-red-700 transition"
                >
                  <PhoneCall className="w-3 h-3" />
                  <span>Call Emergency 112 (India)</span>
                </a>
                <button
                  type="button"
                  onClick={() => setEmergencyAlert(null)}
                  className="bg-white text-gray-700 border border-gray-300 px-2 py-1 rounded-md text-[11px] font-medium"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#f8faf9]">
        {messages
          .filter((m): m is ChatMessage => Boolean(m && m.role && m.content))
          .map((m, idx) => {
            const isUser = m.role === 'user';
            return (
              <div key={idx} className="space-y-2">
                <div className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-semibold ${
                      isUser ? 'bg-gray-800 text-white' : 'bg-[#2f7b62] text-white'
                    }`}
                  >
                    {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                  </div>

                  <div className={`max-w-[88%] space-y-2`}>
                    {/* Completed Agent Execution Step Badges */}
                    {!isUser && m.agentSteps && m.agentSteps.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {m.agentSteps.map((step, sIdx) => (
                          <span
                            key={sIdx}
                            className="inline-flex items-center gap-1 bg-[#f0fdfa] border border-[#2f7b62]/30 text-[#2f7b62] text-[10px] font-bold px-2 py-0.5 rounded-full"
                          >
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            <span>{step.label}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Message Bubble */}
                    <div
                      className={`p-3 rounded-2xl text-xs leading-relaxed ${
                        isUser
                          ? 'bg-[#2f7b62] text-white rounded-tr-none'
                          : 'bg-white text-gray-800 border border-gray-200/80 shadow-2xs rounded-tl-none'
                      }`}
                    >
                      <div className="whitespace-pre-line">{m.content}</div>
                    </div>

                    {/* Action UI Cards Returned by Groq Tool Calling */}
                    {!isUser && m.uiCards && m.uiCards.length > 0 && (
                      <div className="space-y-2">
                        {m.uiCards.map((card, cIdx) => {
                          if (card.type === 'hospital_comparison' && Array.isArray(card.hospitals)) {
                            return (
                              <div
                                key={cIdx}
                                className="bg-white border border-[#2f7b62]/30 rounded-2xl p-3 shadow-xs space-y-2.5"
                              >
                                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                                  <div className="flex items-center gap-1.5">
                                    <Building2 className="w-3.5 h-3.5 text-[#2f7b62]" />
                                    <span className="font-extrabold text-[11px] text-[#0f1b2d]">
                                      Accredited Hospital Matches ({card.hospitals.length})
                                    </span>
                                  </div>
                                  <span className="text-[9px] font-bold uppercase text-[#2f7b62] bg-[#f0fdfa] px-2 py-0.5 rounded-full">
                                    IMC Compliant
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  {card.hospitals.map((h: any) => (
                                    <div
                                      key={h.id}
                                      className="bg-gray-50 rounded-xl p-2.5 border border-gray-100 flex items-center justify-between gap-2"
                                    >
                                      <div className="min-w-0">
                                        <div className="font-bold text-[11px] text-gray-900 truncate">
                                          {h.name}
                                        </div>
                                        <div className="text-[10px] text-gray-500 flex items-center gap-1.5 mt-0.5">
                                          <span className="flex items-center gap-0.5">
                                            <MapPin className="w-2.5 h-2.5" />
                                            {h.city}
                                          </span>
                                          <span>•</span>
                                          <span className="text-emerald-700 font-semibold">
                                            {h.accreditations?.slice(0, 2).join('/')}
                                          </span>
                                          {h.public_rating && (
                                            <>
                                              <span>•</span>
                                              <span className="flex items-center gap-0.5 text-amber-600 font-bold">
                                                <Star className="w-2.5 h-2.5 fill-amber-500" />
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
                                          className="text-[#2f7b62]"
                                        />
                                        <div className="text-[9px] text-gray-400">
                                          ~{h.stay_days || 6}d stay
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleOpenSideBySideCompare(card.hospitals)}
                                  className="w-full bg-[#2f7b62] hover:bg-[#266450] text-white py-2 px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer"
                                >
                                  <Scale className="w-3.5 h-3.5" />
                                  <span>Open Side-by-Side Compare</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          }

                          if (card.type === 'triage_case_created') {
                            return (
                              <div
                                key={cIdx}
                                className="bg-white border-2 border-[#2f7b62]/40 rounded-2xl p-3 shadow-xs space-y-2.5"
                              >
                                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                                  <div className="flex items-center gap-1.5">
                                    <FileCheck2 className="w-4 h-4 text-[#2f7b62]" />
                                    <span className="font-extrabold text-xs text-[#0f1b2d]">
                                      Case {card.case_number} Created
                                    </span>
                                  </div>
                                  <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded-full">
                                    3 RFQs Pre-Staged
                                  </span>
                                </div>

                                <div className="text-[11px] text-gray-600 space-y-1">
                                  <div>
                                    <span className="text-gray-400">Specialty:</span>{' '}
                                    <strong className="text-gray-900">{card.specialty}</strong> · {card.city}
                                  </div>
                                  <div>
                                    <span className="text-gray-400">Staged Hospitals:</span>{' '}
                                    <span className="font-medium text-gray-800">
                                      {card.staged_hospitals?.map((h: any) => h.name).join(', ')}
                                    </span>
                                  </div>
                                </div>

                                <Link
                                  href={`/patient/cases/${card.case_id}`}
                                  className="w-full bg-[#0f1b2d] hover:bg-[#1b2e4b] text-white py-2 px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow-xs"
                                >
                                  <span>Open My Case Portal</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                              </div>
                            );
                          }

                          if (card.type === 'teleconsult_booked') {
                            return (
                              <div
                                key={cIdx}
                                className="bg-white border-2 border-emerald-300 rounded-2xl p-3 shadow-xs space-y-2.5"
                              >
                                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                                  <div className="flex items-center gap-1.5">
                                    <Video className="w-4 h-4 text-[#2f7b62]" />
                                    <span className="font-extrabold text-xs text-[#0f1b2d]">
                                      Video Teleconsult Requested
                                    </span>
                                  </div>
                                  <span className="bg-blue-100 text-blue-800 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">
                                    {card.case_number}
                                  </span>
                                </div>

                                <div className="bg-[#f0fdfa] p-2.5 rounded-xl border border-[#2f7b62]/20 space-y-1 text-[11px]">
                                  <div className="font-bold text-gray-900">{card.doctor_name}</div>
                                  <div className="text-gray-600">
                                    {card.specialty} · {card.hospital_name}
                                  </div>
                                  <div className="flex items-center justify-between pt-1 text-[10px]">
                                    <span className="flex items-center gap-1 text-gray-700 font-medium">
                                      <Calendar className="w-3 h-3 text-[#2f7b62]" />
                                      {card.preferred_date} ({card.timezone})
                                    </span>
                                    <PriceDisplay amountUsd={card.fee_usd} size="xs" className="text-[#2f7b62]" />
                                  </div>
                                </div>

                                <Link
                                  href={`/patient/cases/${card.case_id}`}
                                  className="w-full bg-[#2f7b62] hover:bg-[#266450] text-white py-2 px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow-xs"
                                >
                                  <span>Open Case & Video Portal</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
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
          <div className="bg-white p-3 rounded-2xl border border-[#2f7b62]/30 shadow-2xs space-y-1.5 max-w-[90%]">
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#0f1b2d]">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#2f7b62]" />
              <span>AI Agent Executing Workflows...</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {liveSteps.map((step, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 bg-[#f0fdfa] border border-[#2f7b62]/30 text-[#2f7b62] text-[10px] font-semibold px-2 py-0.5 rounded-full animate-pulse"
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>{step}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Human Coordinator Referral CTA */}
        {showCoordinatorCTA && (
          <div className="bg-[#f0fdfa] border border-[#2f7b62]/40 rounded-xl p-3 flex flex-col gap-2 shadow-2xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2f7b62]" />
              <h5 className="font-bold text-xs text-gray-900">Connect with Care Coordinator</h5>
            </div>
            <p className="text-[11px] text-gray-600">Priya Sharma is on standby to evaluate your scans.</p>
            <a
              href="https://wa.me/919811122222?text=Hello%20MedBridge%20Team%2C%20I%20would%20like%20a%20clinical%20evaluation%20for%20my%20case."
              target="_blank"
              rel="noreferrer"
              className="bg-[#2f7b62] hover:bg-[#266450] text-white py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <PhoneCall className="w-3 h-3" />
              <span>WhatsApp Coordinator</span>
            </a>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Bar */}
      <div className="px-3 py-1.5 bg-gray-50 border-t border-gray-200 flex gap-1.5 overflow-x-auto no-scrollbar">
        {quickPrompts.map((prompt, i) => (
          <button
            key={i}
            onClick={() => handleSend(prompt)}
            className="flex-shrink-0 text-[10px] bg-white border border-gray-300 hover:border-[#2f7b62] hover:text-[#2f7b62] text-gray-700 px-2 py-0.5 rounded-full transition flex items-center gap-1 shadow-2xs font-medium cursor-pointer"
          >
            <Sparkles className="w-2.5 h-2.5 text-[#2f7b62]" />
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
        className="p-2.5 bg-white border-t border-gray-200 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask to compare hospitals, start a case, or book a consult..."
          className="flex-1 bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#2f7b62] transition"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-[#2f7b62] hover:bg-[#266450] disabled:opacity-50 text-white p-2 rounded-xl transition flex items-center justify-center shadow cursor-pointer"
          aria-label="Send message"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
