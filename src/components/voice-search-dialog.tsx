"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, X, Check } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { EditorialDialog } from "./editorial-dialog";
import { AssistantMark } from "./assistant-mark";
import { browserCapturePlatform, VoiceCapture } from "@/lib/voice-capture";
import {
  audioExtension,
  VOICE_MAX_BYTES,
  voiceErrorMessage,
} from "@/lib/voice-search";
type Status = "permission" | "listening" | "processing" | "review" | "error";
export function VoiceSearchDialog({
  onClose,
  onUse,
}: {
  onClose: () => void;
  onUse: (text: string) => void;
}) {
  const { language, t } = useLanguage();
  const [status, setStatus] = useState<Status>("permission"),
    [transcript, setTranscript] = useState(""),
    [error, setError] = useState(""),
    [level, setLevel] = useState(0);
  const capture = useRef<VoiceCapture | null>(null),
    request = useRef<AbortController | null>(null),
    version = useRef(0);
  const stop = useCallback(() => {
    version.current++;
    capture.current?.cancel();
    capture.current = null;
    request.current?.abort();
    request.current = null;
  }, []);
  const close = useCallback(() => {
    stop();
    onClose();
  }, [stop, onClose]);
  const start = useCallback(() => {
    stop();
    const current = version.current;
    setStatus("permission");
    setError("");
    setTranscript("");
    setLevel(0);
    try {
      const recording = new VoiceCapture(browserCapturePlatform(), {
        onListening: () => {
          if (current === version.current) setStatus("listening");
        },
        onLevel: (next) => {
          if (current === version.current) setLevel(next);
        },
        onError: (issue) => {
          if (current === version.current) {
            setError(
              issue.name !== "Error"
                ? voiceErrorMessage(issue.name)
                : issue.message,
            );
            setStatus("error");
          }
        },
        onAudio: async (audio) => {
          if (current !== version.current) return;
          if (!audio.size || audio.size > VOICE_MAX_BYTES) {
            setError("No usable recording was received. Please try again.");
            setStatus("error");
            return;
          }
          setStatus("processing");
          setLevel(0);
          const controller = new AbortController();
          request.current = controller;
          const timeout = setTimeout(() => controller.abort(), 25000);
          try {
            const form = new FormData();
            form.set(
              "audio",
              audio,
              `voice-search.${audioExtension(audio.type)}`,
            );
            form.set("language", language);
            const response = await fetch("/api/search/voice", {
              method: "POST",
              body: form,
              signal: controller.signal,
            });
            const data = await response.json();
            if (current !== version.current) return;
            if (!response.ok)
              throw Error(
                data.error ||
                  "Your recording could not be transcribed. Please try again or type your search.",
              );
            if (typeof data.text !== "string" || !data.text.trim())
              throw Error(
                "No speech was recognised. Try again or type your search.",
              );
            setTranscript(data.text);
            setStatus("review");
          } catch (issue) {
            if (current !== version.current) return;
            setError(
              controller.signal.aborted
                ? "Voice search took too long. Please try again or type your search."
                : issue instanceof Error
                  ? issue.message
                  : "Your recording could not be transcribed. Please try again or type your search.",
            );
            setStatus("error");
          } finally {
            clearTimeout(timeout);
            if (request.current === controller) request.current = null;
          }
        },
      });
      capture.current = recording;
      void recording.start();
    } catch (issue) {
      setError(
        issue instanceof Error
          ? issue.message
          : "Voice search could not start. Please try again or type your search.",
      );
      setStatus("error");
    }
  }, [language, stop]);
  useEffect(() => {
    start();
    return stop;
  }, [start, stop]);
  useEffect(() => {
    const away = () => {
      if (document.hidden) close();
    };
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  }, [close]);
  const description =
    status === "permission"
      ? "Allow microphone access in your browser to begin."
      : status === "listening"
        ? "I'm listening. Say a treatment, hospital, specialist or city."
        : status === "processing"
          ? "Turning your recording into search text…"
          : status === "review"
            ? "Check what we heard. You can edit it before searching."
            : error;
  return (
    <EditorialDialog
      open
      onClose={close}
      title={t("Voice search")}
      hideHeader
      fullScreen
    >
      <section className="voice-search-screen" data-state={status}>
        <button
          type="button"
          className="voice-close"
          aria-label={t("Close voice search")}
          onClick={close}
        >
          <X size={22} />
        </button>
        <div className="voice-brand">
          <span className="voice-brand-icon">
            <AssistantMark size={28} />
          </span>
          <span>MedBridge</span>
        </div>
        <h2>{t("Tell us what care you need.")}</h2>
        <div
          className={`voice-mic-wrap ${status === "listening" ? "is-listening" : ""}`}
        >
          <button
            type="button"
            className="voice-mic"
            style={{ transform: `scale(${1 + level * 0.06})` }}
            aria-label={t(
              status === "listening"
                ? "Finish recording"
                : status === "error"
                  ? "Try voice search again"
                  : "Microphone",
            )}
            disabled={status !== "listening" && status !== "error"}
            onClick={() =>
              status === "error" ? start() : capture.current?.finish()
            }
          >
            {status === "review" ? (
              <Check size={44} strokeWidth={1.6} />
            ) : (
              <Mic size={44} strokeWidth={1.6} />
            )}
          </button>
        </div>
        <p
          className="voice-description"
          role={status === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {t(description)}
        </p>
        {status === "listening" && (
          <p className="voice-hint">
            {t("Pause when you're done, or tap the microphone to finish.")}
          </p>
        )}
        {status === "review" && (
          <label className="voice-transcript">
            <span>{t("Your search")}</span>
            <input
              autoFocus
              maxLength={180}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              className="editorial-field mt-2"
            />
          </label>
        )}
        <div className="voice-actions">
          {status === "review" && (
            <button
              className="editorial-button"
              disabled={!transcript.trim()}
              onClick={() => {
                const text = transcript.trim();
                stop();
                onUse(text);
              }}
            >
              {t("Use this search")}
            </button>
          )}
          {(status === "review" || status === "error") && (
            <button className="voice-secondary" onClick={start}>
              {t("Try again")}
            </button>
          )}
          <button className="voice-secondary" onClick={close}>
            {t(status === "error" ? "Type instead" : "Cancel")}
          </button>
        </div>
        <p className="voice-privacy">
          {t("Your microphone stops when you finish or close voice search.")}
        </p>
      </section>
    </EditorialDialog>
  );
}
