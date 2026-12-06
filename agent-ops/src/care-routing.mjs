/** Local operational routing: question text never leaves the worker for a public model. */
export function routeEnquiry(text = "") {
  const q = text.toLowerCase(),
    routes = [];
  for (const [name, pattern] of Object.entries({
    payment: /pay|invoice|cost|fee|price|budget|refund/,
    appointment: /appointment|consult|meeting|schedule|time|doctor/,
    travel: /visa|flight|airport|hotel|pickup|transport|arrival/,
    records: /report|upload|document|scan|second opinion|record/,
  }))
    if (pattern.test(q)) routes.push(name);
  return routes.length ? routes : ["care_team"];
}
export function careReply({
  routes,
  consultation,
  quote,
  visaStatus,
  travelTasks = [],
}) {
  const lines = [
    "Thank you for your message. Here is what is currently recorded in your care workspace.",
  ];
  if (routes.includes("payment")) {
    if (consultation?.payment_status === "paid")
      lines.push(
        "Your latest consultation is marked paid. You do not need to pay that consultation again. Open the appointment for its current status.",
      );
    else if (consultation?.workflow_state === "awaiting_payment")
      lines.push(
        "A consultation time is awaiting payment. Open the appointment to review your local time and the exact charge currency. Payment should only be made while its payment window is still open.",
      );
    else if (quote?.is_verified && ["sent", "accepted"].includes(quote.status))
      lines.push(
        "A reviewed hospital quote is available in your case. Please check its itemised inclusions, exclusions and validity before accepting it. A quote is not a confirmed payment balance.",
      );
    else
      lines.push(
        "A final treatment amount must be confirmed by the hospital in an itemised quote. A coordinator can request the quote and explain its inclusions before you commit.",
      );
  }
  if (routes.includes("appointment")) {
    if (consultation?.starts_at)
      lines.push(
        "An appointment time is recorded. Open the appointment to see it in your saved timezone alongside the specialist’s timezone. Confirm the current payment and schedule status there before joining.",
      );
    else
      lines.push(
        "Your specialist or hospital needs to confirm a suitable appointment time. Please share your preferred date, local time and timezone so the care team can coordinate it.",
      );
  }
  if (routes.includes("travel")) {
    lines.push(
      visaStatus === "issued"
        ? "Your case records an issued visa invitation. Please review the document in your case; the invitation does not itself grant a visa."
        : "The care team can coordinate a hospital invitation once the relevant hospital arrangements are confirmed. Visa approval is decided by the issuing authority.",
    );
    if (travelTasks.length)
      lines.push(
        "Travel support tasks are recorded in your case. Check the latest assignment details and ask the coordinator to confirm any change to flight, pickup or accommodation.",
      );
    else
      lines.push(
        "Please share your arrival date and any pickup or stay preferences in the travel section so the team can coordinate the practical arrangements.",
      );
  }
  if (routes.includes("records"))
    lines.push(
      "You may upload existing reports or select relevant files from your private report vault. Sharing is optional and only the records you select are copied to this case. Your specialist will confirm which records are relevant.",
    );
  if (routes.includes("care_team"))
    lines.push(
      "Your coordinator will review the question with the relevant care team. A specialist confirms medical interpretation and treatment options. Please tell us the specific decision or arrangement you need help with.",
    );
  lines.push(
    "If you would like a call, please share a suitable contact time and timezone. We will confirm the next step with you.",
  );
  return lines.join("\n\n");
}
