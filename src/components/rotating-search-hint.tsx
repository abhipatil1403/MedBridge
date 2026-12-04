"use client";
import { useEffect, useState } from "react";
export function RotatingSearchHint({
  hints,
  visible,
}: {
  hints: string[];
  visible: boolean;
}) {
  const [text, setText] = useState(hints[0] || "");
  const key = hints.join("\u0000");
  useEffect(() => {
    if (!visible) return;
    const options = key.split("\u0000").filter(Boolean),
      media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!options.length) return;
    let timer: ReturnType<typeof setTimeout>,
      cancelled = false;
    const segments = (word: string) =>
      typeof Intl.Segmenter !== "undefined"
        ? Array.from(
            new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
              word,
            ),
            (s) => s.segment,
          )
        : Array.from(word);
    let index = 0,
      letters = segments(options[0]),
      length = letters.length,
      erasing = true;
    setText(options[0]);
    const frame = () => {
      if (cancelled) return;
      if (erasing) {
        length--;
        if (length <= 0) {
          index = (index + 1) % options.length;
          letters = segments(options[index]);
          length = 0;
          erasing = false;
        }
      } else length++;
      setText(letters.slice(0, length).join(""));
      const complete = !erasing && length >= letters.length;
      if (complete) erasing = true;
      timer = setTimeout(
        frame,
        complete ? 2300 : length === 0 ? 220 : erasing ? 24 : 65,
      );
    };
    const motion = () => {
      clearTimeout(timer);
      index = 0;
      letters = segments(options[0]);
      length = letters.length;
      erasing = true;
      setText(options[0]);
      if (!media.matches) timer = setTimeout(frame, 2300);
    };
    motion();
    media.addEventListener("change", motion);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      media.removeEventListener("change", motion);
    };
  }, [key, visible]);
  return visible ? (
    <span className="hero-search-hint" aria-hidden="true">
      {text}
      <span className="hero-hint-caret" />
    </span>
  ) : null;
}
