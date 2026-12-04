"use client";
import { useState } from "react";
import Image from "next/image";
import { Bot } from "lucide-react";
import assets from "@/data/assistant-assets.json";
export function AssistantMark({ size = 32 }: { size?: number }) {
  const [failed, setFailed] = useState(false);
  return assets.chatbotLogo && !failed ? (
    <Image
      src="/images/chatbot.webp"
      alt=""
      width={size}
      height={size}
      sizes={`${size}px`}
      className="h-full w-full object-contain"
      onError={() => setFailed(true)}
    />
  ) : (
    <Bot size={size} strokeWidth={1.35} aria-hidden="true" />
  );
}
