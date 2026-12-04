"use client";
import { useLanguage } from "@/context/language-context";
import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
export function TranslatedText({ text }: { text: string }) {
  const { t } = useLanguage();
  return <>{t(text)}</>;
}
export function LocalizedInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const { t } = useLanguage();
  return (
    <input
      {...props}
      placeholder={props.placeholder ? t(props.placeholder) : undefined}
      aria-label={props["aria-label"] ? t(props["aria-label"]) : undefined}
    />
  );
}
export function LocalizedTextarea(
  props: TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  const { t } = useLanguage();
  return (
    <textarea
      {...props}
      placeholder={props.placeholder ? t(props.placeholder) : undefined}
      aria-label={props["aria-label"] ? t(props["aria-label"]) : undefined}
    />
  );
}
