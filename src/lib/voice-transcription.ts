import Groq from "groq-sdk";
import { transcriptionLanguage } from "./voice-search";
export const voiceTranscriber = {
  async transcribe(file: File, language: string, signal: AbortSignal) {
    const client = new Groq({
      apiKey: process.env.GROQ_API_KEY || "",
      maxRetries: 0,
    });
    const result = await client.audio.transcriptions.create(
      {
        file,
        model: "whisper-large-v3-turbo",
        language: transcriptionLanguage(language),
        response_format: "json",
        temperature: 0,
      },
      { signal },
    );
    return result.text;
  },
};
