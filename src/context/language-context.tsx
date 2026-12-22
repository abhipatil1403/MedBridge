"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { languageCode, translate, type Language } from "@/lib/languages";
type State = {
  language: Language;
  messages: Record<string, string>;
  setLanguage: (code: Language) => Promise<void>;
  pending: boolean;
  error: string;
  t: (text: string) => string;
};
const LanguageContext = createContext<State>({
  language: "en",
  messages: {},
  setLanguage: async () => {},
  pending: false,
  error: "",
  t: (text) => text,
});
export function LanguageProvider({
  children,
  initialLanguage = "en",
  initialMessages = {},
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
  initialMessages?: Record<string, string>;
}) {
  const [language, setCode] = useState(initialLanguage),
    [messages, setMessages] = useState(initialMessages),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);
  async function setLanguage(code: Language) {
    if (pending || code === language) return;
    setPending(true);
    setError("");
    try {
      let next: Record<string, string> = {};
      if (code !== "en") {
        const r = await fetch(`/locales/${code}.json`);
        if (!r.ok)
          throw Error("This language could not be loaded. Please try again.");
        const extra=await fetch(`/locales/supplement/${code}.json`).then(response=>response.ok?response.json():{}).catch(()=>({}));
        next = {...extra,...await r.json()};
      }
      setMessages(next);
      setCode(languageCode(code));
      document.cookie = `medbridge_language=${code};path=/;max-age=31536000;SameSite=Lax${location.protocol === "https:" ? ";Secure" : ""}`;
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Language could not be changed.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <LanguageContext.Provider
      value={{
        language,
        messages,
        setLanguage,
        pending,
        error,
        t: (text) => translate(messages, text),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}
export const useLanguage = () => useContext(LanguageContext);
