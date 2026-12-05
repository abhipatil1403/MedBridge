/** Cards carry the facts once; keep the surrounding answer short and readable. */
export function careAnswer(content: string, cards: { type: string }[] = []) {
  if (cards.some((c) => c.type === "handoff" || c.type === "quote"))
    return content;
  if (cards.some((c) => c.type === "costs"))
    return "Compare the planning ranges below. Your hospital will confirm an itemised quote for your case.";
  if (cards.some((c) => c.type === "hospital"))
    return "These hospital listings match your request. Review their listed accreditations and specialties below, or tell me your preferred city.";
  if (cards.some((c) => c.type === "treatment"))
    return "Explore the published treatment information below. You can view the procedure or find hospital options for your next step.";
  if (cards.some((c) => c.type === "specialist"))
    return "These specialist profiles match your request. Open a profile to review the details or request a consultation.";
  return content;
}
