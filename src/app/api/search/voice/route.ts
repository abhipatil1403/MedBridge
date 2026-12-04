import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { voiceTranscriber } from "@/lib/voice-transcription";
import {
  cleanTranscript,
  validVoiceAudio,
  VOICE_MAX_BYTES,
} from "@/lib/voice-search";
export const runtime = "nodejs";
export const maxDuration = 30;
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin)
    return NextResponse.json(
      { error: "Voice search must be opened on this website." },
      { status: 403 },
    );
  if (Number(req.headers.get("content-length")) > VOICE_MAX_BYTES + 65536)
    return NextResponse.json(
      { error: "This recording is too large. Try a shorter search." },
      { status: 413 },
    );
  try {
    const form = await req.formData(),
      file = form.get("audio");
    if (!(file instanceof File) || file.size < 1000)
      return NextResponse.json(
        { error: "No recording was received. Please try again." },
        { status: 400 },
      );
    if (file.size > VOICE_MAX_BYTES)
      return NextResponse.json(
        { error: "This recording is too large. Try a shorter search." },
        { status: 413 },
      );
    if (
      !validVoiceAudio(
        file.type,
        new Uint8Array(await file.slice(0, 16).arrayBuffer()),
      )
    )
      return NextResponse.json(
        {
          error:
            "This recording format is not supported. Please type your search.",
        },
        { status: 415 },
      );
    if (!process.env.GROQ_API_KEY)
      return NextResponse.json(
        {
          error:
            "Voice search is temporarily unavailable. Please type your search.",
        },
        { status: 503 },
      );
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const key = createHmac(
      "sha256",
      process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    )
      .update(ip)
      .digest("hex");
    const limit = await supabaseAdmin.rpc("mb_allow_voice_search", {
      p_key: key,
    });
    if (limit.error)
      return NextResponse.json(
        {
          error:
            "Voice search is temporarily unavailable. Please type your search.",
        },
        { status: 503 },
      );
    if (!limit.data)
      return NextResponse.json(
        {
          error:
            "Too many voice searches. Please wait a minute or type your search.",
        },
        { status: 429, headers: { "Retry-After": "60" } },
      );
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(20000)]);
    const text = cleanTranscript(
      await voiceTranscriber.transcribe(
        file,
        String(form.get("language") || "en"),
        signal,
      ),
    );
    if (!text)
      return NextResponse.json(
        { error: "No speech was recognised. Try again or type your search." },
        { status: 422 },
      );
    return NextResponse.json(
      { text },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const status = (error as { status?: number })?.status;
    if (status === 429)
      return NextResponse.json(
        {
          error:
            "Voice search is busy. Please try again shortly or type your search.",
        },
        { status: 429, headers: { "Retry-After": "30" } },
      );
    return NextResponse.json(
      {
        error:
          "Your recording could not be transcribed. Please try again or type your search.",
      },
      { status: 503 },
    );
  }
}
