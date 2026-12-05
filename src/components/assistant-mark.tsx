"use client";
import { useState } from "react";
import Image from "next/image";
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
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 5.5h12a5.5 5.5 0 0 1 5.5 5.5v9a5.5 5.5 0 0 1-5.5 5.5h-9L6 30v-5.9A5.5 5.5 0 0 1 4.5 20v-9A5.5 5.5 0 0 1 10 5.5Z" />
      <path d="M8 17h4l3-6 4 10 3-4h3" />
    </svg>
  );
}
