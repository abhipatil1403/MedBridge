"use client";
import { useState } from "react";
import Image from "next/image";
import assets from "@/data/assistant-assets.json";
import { createAssetIcon } from "./ui-icon";
const SuppliedAssistantMark = createAssetIcon("AssistantMark", "assistant-mark");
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
    <SuppliedAssistantMark size={size} />
  );
}
