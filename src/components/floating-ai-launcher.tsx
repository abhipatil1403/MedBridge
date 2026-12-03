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

  // 1. Strict Role & Route Scoping (Patients & Public Only)
  // Completely hide/unmount on non-patient role dashboards and auth pages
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
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end">
      {/* 1. Full Chat Drawer Window (Open State) */}
      {isOpen && (
        <div className="w-[380px] sm:w-[420px] max-w-[calc(100vw-2rem)] shadow-2xl rounded-2xl border border-gray-200 overflow-hidden bg-white animate-in fade-in slide-in-from-bottom-3 duration-200 mb-3 z-[9999] max-h-[calc(100vh-140px)] flex flex-col">
          <div className="bg-[#0f1b2d] px-4 py-3 text-white flex items-center justify-between border-b border-gray-800 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <div className="w-8 h-8 rounded-xl bg-[#2f7b62] flex items-center justify-center text-white shadow-xs">
                  <Bot className="w-4 h-4" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0f1b2d]" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs">MedBridge Care Assistant</span>
                  <span className="bg-emerald-500/20 text-emerald-400 text-[9px] px-1.5 py-0.2 rounded-full font-bold">
                    Online
                  </span>
                </div>
                <p className="text-[10px] text-gray-400">Live Hospital & Surgical Intelligence</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                className="text-gray-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
                title="Restart chat"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
                title="Minimize chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="h-[460px] max-h-[calc(100vh-210px)] flex flex-col min-h-0">
            <PatientAIChat key={chatKey} isFloating initialPrompt={externalPrompt} />
          </div>
        </div>
      )}

      {/* 2. Sleek Compact Floating Circular Launcher Button (Default minimized on initial load) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setExternalPrompt(undefined);
          }}
          className="w-14 h-14 rounded-full bg-[#2f7b62] hover:bg-[#266450] text-white shadow-lg hover:scale-105 active:scale-95 transition-all flex flex-col items-center justify-center border border-white/20 cursor-pointer group"
          title="Ask AI Care Assistant"
          aria-label="Ask AI Care Assistant"
        >
          <span className="relative flex h-2 w-2 mb-0.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-25" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <Bot className="w-5 h-5 text-white group-hover:rotate-12 transition-transform" />
          <span className="text-[9px] font-bold tracking-tight mt-0.5 leading-none">Ask AI</span>
        </button>
      )}
    </div>
  );
}
