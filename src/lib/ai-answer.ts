/** Cards carry the facts once; keep the surrounding answer short and readable. */
export function careAnswer(content: string, cards: { type: string }[] = []) {
  if (cards.some((c) => c.type === "handoff" || c.type === "quote"))
    return content;
  if (cards.some((c) => c.type === "costs"))
    return "Compare the planning ranges below. Your hospital will confirm an itemised quote for your case.";
  return content;
}
