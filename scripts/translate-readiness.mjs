// Sends only checked-in interface labels, never patient records or runtime content.
import fs from "node:fs/promises";
import ts from "typescript";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
const files = [
  "src/components/readiness-workspace.tsx",
  "src/components/system-readiness.tsx",
  "src/components/account-security.tsx",
  "src/components/consultation-followthrough.tsx",
  "src/components/assistant-feedback.tsx",
  "src/components/consult-booking-modal.tsx",
  "src/lib/readiness-labels.ts",
];
const strings = new Set();
for (const file of files) {
  const source = ts.createSourceFile(
    file,
    await fs.readFile(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  function walk(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      ["t", "field", "area", "select"].includes(node.expression.text) &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    )
      strings.add(node.arguments[0].text);
    if (
      file.endsWith("readiness-labels.ts") &&
      ts.isPropertyAssignment(node) &&
      ts.isStringLiteral(node.initializer)
    )
      strings.add(node.initializer.text);
    if (
      ts.isPropertyAssignment(node) &&
      [
        "care",
        "support",
        "intake",
        "credentials",
        "finance",
        "caregivers",
        "sharing",
        "availability",
        "privacy",
        "services",
        "operations",
        "team",
      ].includes(node.name.getText(source)) &&
      ts.isStringLiteral(node.initializer)
    )
      strings.add(node.initializer.text);
    ts.forEachChild(node, walk);
  }
  walk(source);
}
[
  "open",
  "reviewing",
  "waiting patient",
  "completed",
  "cancelled",
  "resolved",
  "closed",
  "accepted",
  "rejected",
  "quoted",
  "in progress",
  "disputed",
  "verified",
  "expired",
  "settled",
  "task",
  "ticket",
  "reschedule",
  "aftercare",
  "opinion",
  "credential",
  "obligation",
  "partner order",
  "privacy",
  "normal",
  "high",
  "urgent",
  "scheduling",
  "quotes",
  "billing",
  "clinical",
  "available",
  "blocked",
  "progress",
  "reports",
  "Next steps",
  "Care plan & next steps",
  "Support & resolutions",
  "Payments & obligations",
  "Patient intake",
  "Family access",
  "Sharing history",
  "Privacy requests",
  "Availability",
  "Credentials",
  "Exceptions & performance",
  "Team permissions",
  "Service bookings",
  "Account security",
  "Six-digit code",
  "Add authenticator",
  "Sign out on all devices",
  "Change password",
  "Forgot password?",
].forEach((s) => strings.add(s));
const languages = {
  ar: "Arabic",
  fr: "French",
  de: "German",
  ru: "Russian",
  es: "Spanish",
  pt: "Portuguese",
  uz: "Uzbek",
  ky: "Kyrgyz",
  sv: "Swedish",
  hi: "Hindi",
  bn: "Bengali",
  sw: "Swahili",
  ha: "Hausa",
  yo: "Yoruba",
  ig: "Igbo",
};
let requests = 0;
for (const [code, language] of Object.entries(languages)) {
  const file = `public/locales/${code}.json`,
    messages = JSON.parse(await fs.readFile(file, "utf8")),
    missing = [...strings].filter((s) => s && !messages[s]);
  for (let start = 0; start < missing.length; start += 60) {
    const batch = missing.slice(start, start + 60);
    let accepted = false;
    for (let retry = 0; retry < 5 && !accepted; retry++) {
      if (++requests > 110)
        throw Error(
          "Bounded translation request limit reached; rerun to resume cached work",
        );
      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            authorization: "Bearer " + process.env.GROQ_API_KEY,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            model: "openai/gpt-oss-120b",
            messages: [
              {
                role: "system",
                content: `Translate the supplied English medical-care coordination interface labels into ${language}. Return a JSON object with the EXACT English strings as keys and translations as string values. Preserve numbers, product names, paths, account-security meaning and the distinction between requests and confirmed bookings. No added claims, commentary or diagnosis.`,
              },
              { role: "user", content: JSON.stringify(batch) },
            ],
            temperature: 0.1,
            max_completion_tokens: 12000,
            response_format: { type: "json_object" },
          }),
          signal: AbortSignal.timeout(60000),
        },
      );
      if (!response.ok) {
        if (response.status === 429 || response.status >= 500) {
          await new Promise((r) =>
            setTimeout(r, Math.min(30000, 5000 * 2 ** retry)),
          );
          continue;
        }
        throw Error(
          "Translation provider rejected the request: " + response.status,
        );
      }
      const data = await response.json();
      let translated;
      try {
        translated = JSON.parse(data.choices[0].message.content);
      } catch {
        continue;
      }
      if (
        batch.some(
          (s) => typeof translated[s] !== "string" || !translated[s].trim(),
        )
      )
        continue;
      for (const source of batch) messages[source] = translated[source];
      await fs.writeFile(file, JSON.stringify(messages, null, 2) + "\n");
      accepted = true;
    }
    if (!accepted) throw Error("Translation batch failed for " + code);
  }
  console.log(JSON.stringify({ language: code, added: missing.length }));
}
console.log(
  JSON.stringify({ translatedInterfaceStrings: strings.size, requests }),
);
