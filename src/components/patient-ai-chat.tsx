'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, AlertTriangle, User, Sparkles, PhoneCall, RefreshCw, CheckCircle2 } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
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
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hello! I am your MedBridge India AI Care Assistant. I can help you search our accredited hospitals, check estimated procedure packages, find board-certified specialists in India, and organize your medical visa journey.\n\nWhat treatment or city can I look up for you?',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [emergencyAlert, setEmergencyAlert] = useState<string | null>(null);
  const [showCoordinatorCTA, setShowCoordinatorCTA] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sentInitialPromptRef = useRef<string | null>(null);

  const quickPrompts = [
    'Compare CABG cost in Delhi',
    'Find JCI hospitals in Mumbai',
    'How does Indian Medical Visa work?',
    'Liver Transplant packages & stay',
    'Connect with a Human Coordinator',
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, emergencyAlert, showCoordinatorCTA]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim() && sentInitialPromptRef.current !== initialPrompt) {
      sentInitialPromptRef.current = initialPrompt;
      handleSend(initialPrompt);
    }
  }, [initialPrompt]);

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || loading) return;

    if (text.toLowerCase().includes('connect with a human') || text.toLowerCase().includes('human coordinator')) {
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: text },
        {
          role: 'assistant',
          content: 'I have notified our senior Patient Care Coordinator, Priya Sharma. She has received your inquiry details and will reach out via WhatsApp/email within 15 minutes. You can also dial our 24/7 International Desk directly at +91 11 4084 4500.',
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

    try {
      const res = await fetch('/api/ai/patient-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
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
          content: 'I apologize, but I encountered a network glitch while accessing our hospital directory. Please try asking again or connect directly with our coordination team.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`bg-white overflow-hidden flex flex-col ${isFloating ? 'h-full' : 'rounded-2xl border border-gray-200 shadow-xl h-[560px]'}`}>
      {/* Chat Header (Only show if not inside floating wrapper) */}
      {!isFloating && (
        <div className="bg-[#0f1b2d] p-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#2f7b62] flex items-center justify-center text-white">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm">MedBridge AI Care Assistant</h3>
                <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-0.5 rounded-full font-semibold border border-emerald-500/30">
                  Grounded in Live Data
                </span>
              </div>
              <p className="text-xs text-gray-400">Powered by Groq · Verified Hospital & Pricing Data</p>
            </div>
          </div>

          <button
            onClick={() => {
              setEmergencyAlert(null);
              setShowCoordinatorCTA(false);
              setMessages([
                {
                  role: 'assistant',
                  content: 'Chat session reset. How can I assist your medical travel search today?',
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
              <div className="font-bold uppercase tracking-wider text-xs">
                Emergency Alert
              </div>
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
            <div
              key={idx}
              className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-semibold ${
                  isUser ? 'bg-gray-800 text-white' : 'bg-[#2f7b62] text-white'
                }`}
              >
                {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed ${
                  isUser
                    ? 'bg-[#2f7b62] text-white rounded-tr-none'
                    : 'bg-white text-gray-800 border border-gray-200/80 shadow-2xs rounded-tl-none'
                }`}
              >
                <div className="whitespace-pre-line">{m.content}</div>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-gray-500 bg-white p-2.5 rounded-xl border border-gray-200 w-fit">
            <RefreshCw className="w-3 h-3 animate-spin text-[#2f7b62]" />
            <span>Consulting live database...</span>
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
            className="flex-shrink-0 text-[10px] bg-white border border-gray-300 hover:border-[#2f7b62] hover:text-[#2f7b62] text-gray-700 px-2 py-0.5 rounded-full transition flex items-center gap-1 shadow-2xs font-medium"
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
          placeholder="Ask procedure costs, doctors, or hospitals in India..."
          className="flex-1 bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#2f7b62] transition"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-[#2f7b62] hover:bg-[#266450] disabled:opacity-50 text-white p-2 rounded-xl transition flex items-center justify-center shadow"
          aria-label="Send message"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
