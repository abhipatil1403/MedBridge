import { plainError } from "./policy.mjs";

// Explicitly labelled administrative templates; no model, medical inference or API cost.
export function templateDraft({ input }) {
  let data;
  if (input.contact && input.campaign) {
    if (!/^(en|english)$/i.test(input.contact.language || "en"))
      throw plainError("TEMPLATE_LANGUAGE", "An English template requires translation and review for this contact's language.");
    const name = String(input.contact.name || "team").slice(0, 100);
    const organization = String(input.contact.organization || "your organisation").slice(0, 160);
    data = {
      subject: "MedBridge introduction for " + organization,
      body: `Hello ${name},\n\nI am reaching out from MedBridge India to introduce our care coordination portal to ${organization}. Patients can explore hospital and specialist directories and choose how to share their reports. Partner service listings are reviewed separately.\n\nOur proposed conversation concerns: ${String(input.campaign.goal || input.campaign.name).slice(0, 500)}\n\nWould you be open to discussing whether there is a relevant way to work together? This is an introduction and does not imply an existing partnership or commitment.\n\nThank you,\nMedBridge India care coordination team`,
    };
  } else if (input.brief && Array.isArray(input.evidence) && input.evidence.length) {
    const references = input.evidence.slice(0, 8);
    data = {
      title: String(input.brief.title).slice(0, 160),
      summary: "Editorial template for human completion: organise questions, check the listed sources and confirm the next step with the care team.",
      body: `Editorial draft — template mode\n\nThis is a structured starting point for an editor, not an AI-written medical article or a summary of study findings.\n\nTopic: ${String(input.brief.title).slice(0, 160)}\nAudience: ${String(input.brief.audience || "Patients and families").slice(0, 160)}\n\nStart with the question\nRecord what the reader needs to understand and which decision they are preparing for. A source title or trial registration alone cannot establish that a treatment is suitable or effective.\n\nKeep the practical details together\nAsk the care team to confirm the applicable services, quote inclusions, appointment arrangements and follow-up responsibilities. Record what is confirmed and what still needs clarification.\n\nEvidence for editorial review\n${references.map((e, i) => `${i + 1}. ${String(e.title).split(/\s+/).slice(0, 20).join(" ")}\n${e.url}\nEvidence ID: ${e.id}`).join("\n\n")}\n\nBefore publication\nRead the original sources, check their dates and limitations, replace this outline with evidence-supported original writing, and review every clinical statement with an appropriate specialist. The references above are reading links; this template makes no claim about their findings. Clinical advice and final treatment quotes come from the treating provider.`,
      evidence_ids: references.map(e => e.id),
    };
  } else throw plainError("TEMPLATE_INPUT", "A supported campaign or evidence-backed editorial brief is required.");
  return { data, model: "administrative-template-v1 (no AI)", usage: { total_tokens: 0 }, template: true };
}
