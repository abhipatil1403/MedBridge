import summaries from "@/data/mail-summaries.json";
type Content = { subject: string; html: string; text: string };
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
/** Bilingual logistics: native-language summary plus the complete original audit-friendly details. */
export function localizeMail(
  content: Content,
  language: string | undefined,
  event: string,
  url: string,
) {
  const aliases: Record<string, string> = {
    arabic: "ar",
    french: "fr",
    german: "de",
    russian: "ru",
    spanish: "es",
    portuguese: "pt",
    uzbek: "uz",
    kyrgyz: "ky",
    swedish: "sv",
    hindi: "hi",
    bengali: "bn",
    swahili: "sw",
    hausa: "ha",
    yoruba: "yo",
    igbo: "ig",
  };
  const selected = (language || "en").toLowerCase();
  const code = aliases[selected] || selected;
  const d = (
    summaries as Record<
      string,
      { title: string; open: string; events: Record<string, string> }
    >
  )[code];
  if (!d) return content;
  const summary =
    d.events[event.startsWith("reminder") ? "reminder" : event] ||
    d.events.update;
  return {
    subject: d.title + " — " + content.subject,
    text: summary + "\n" + d.open + ": " + url + "\n\n" + content.text,
    html:
      `<div lang="${code}" dir="${code === "ar" ? "rtl" : "ltr"}" style="font:16px Arial;line-height:1.7;padding:24px;max-width:560px;margin:auto"><h2>${escape(d.title)}</h2><p>${escape(summary)}</p><a href="${escape(url)}">${escape(d.open)}</a></div>` +
      content.html,
  };
}
