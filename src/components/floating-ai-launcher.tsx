'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Bot, X, RotateCcw } from 'lucide-react';
import { PatientAIChat } from './patient-ai-chat';

export function FloatingAILauncher() {
  const [isOpen, setIsOpen] = useState(false);
  const [externalPrompt, setExternalPrompt] = useState<string | undefined>(undefined);
  const [chatKey, setChatKey] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    const handleOpenAI = (e: Event) => {
      const customEvent = e as CustomEvent<{ prompt?: string }>;
      setIsOpen(true);
      if (customEvent.detail?.prompt) {
        setExternalPrompt(customEvent.detail.prompt);
      }
    };

    window.addEventListener('open_medbridge_ai', handleOpenAI);
    return () => window.removeEventListener('open_medbridge_ai', handleOpenAI);
  }, []);

  const isExcludedRoute =
    pathname.startsWith('/ops') ||
    pathname.startsWith('/provider') ||
    pathname.startsWith('/compliance') ||
    pathname.startsWith('/partner') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/signup');

  if (isExcludedRoute) {
    return null;
  }

  const handleResetChat = () => {
    setExternalPrompt(undefined);
    setChatKey((prev) => prev + 1);
  };

  return (
    <div className="fixed bottom-5 right-5 z-[9999] flex flex-col items-end">
      {/* Crisp Hairline-Bordered 380px Drawer */}
      {isOpen && (
        <div className="w-[380px] max-w-[calc(100vw-2rem)] shadow-lg rounded-xl border border-slate-200/80 overflow-hidden bg-white mb-3 z-[9999] max-h-[calc(100vh-110px)] flex flex-col">
          <div className="bg-[#0B1F3A] px-3.5 py-2.5 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#0B5C4C] flex items-center justify-center text-white">
                <Bot strokeWidth={1.35} className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs">MedBridge AI Agent</span>
                  <span className="bg-[#14826D]/30 text-emerald-300 text-[9px] px-1.5 py-0.5 rounded-md font-semibold">
                    Live Tools
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">Hospital Compare • Case Triage • Teleconsult</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
                title="Restart chat"
              >
                <RotateCcw strokeWidth={1.35} className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
                title="Minimize chat"
              >
                <X strokeWidth={1.35} className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="h-[460px] max-h-[calc(100vh-180px)] flex flex-col min-h-0">
            <PatientAIChat key={chatKey} isFloating initialPrompt={externalPrompt} />
          </div>
        </div>
      )}

      {/* Clean Circular #0B5C4C Trigger */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setExternalPrompt(undefined);
          }}
          className="w-12 h-12 rounded-full bg-[#0B5C4C] hover:bg-[#14826D] text-white shadow-md hover:scale-105 active:scale-95 transition-all flex items-center justify-center border border-white/20 cursor-pointer"
          title="Open MedBridge AI Agent"
          aria-label="Open MedBridge AI Agent"
        >
          <Bot strokeWidth={1.35} className="w-5 h-5 text-white" />
        </button>
      )}
    </div>
  );
}
