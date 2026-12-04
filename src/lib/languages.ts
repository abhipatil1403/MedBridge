export const languages = [
  { code: "en", name: "English", native: "English" },
  { code: "ar", name: "Arabic", native: "العربية" },
  { code: "fr", name: "French", native: "Français" },
  { code: "de", name: "German", native: "Deutsch" },
  { code: "ru", name: "Russian", native: "Русский" },
  { code: "es", name: "Spanish", native: "Español" },
  { code: "pt", name: "Portuguese", native: "Português" },
  { code: "uz", name: "Uzbek", native: "O‘zbekcha" },
  { code: "ky", name: "Kyrgyz", native: "Кыргызча" },
  { code: "sv", name: "Swedish", native: "Svenska" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "bn", name: "Bengali", native: "বাংলা" },
  { code: "sw", name: "Swahili", native: "Kiswahili" },
  { code: "ha", name: "Hausa", native: "Hausa" },
  { code: "yo", name: "Yoruba", native: "Yorùbá" },
  { code: "ig", name: "Igbo", native: "Igbo" },
] as const;
export type Language = (typeof languages)[number]["code"];
export function languageCode(value: unknown): Language {
  return languages.some((l) => l.code === value) ? (value as Language) : "en";
}
export function translate(messages: Record<string, string>, text: string) {
  return Object.hasOwn(messages, text) && typeof messages[text] === "string"
    ? messages[text]
    : text;
}
