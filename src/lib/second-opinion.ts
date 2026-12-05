export type OpinionBrief = {
  currentPlan: string;
  priorities: string[];
  questions: string;
  records: string[];
};
const labels = [
  "Current plan",
  "What matters to me",
  "Questions for the specialist",
  "Records I can share",
];
export function buildOpinionBrief(brief: OpinionBrief) {
  return (
    "Second-opinion decision brief\n\n" +
    [
      brief.currentPlan,
      brief.priorities.join("; "),
      brief.questions,
      brief.records.join("; ") || "To discuss with the care team",
    ]
      .map((value, index) => labels[index] + ":\n" + value.trim())
      .join("\n\n")
  );
}
export function parseOpinionBrief(value: unknown): OpinionBrief | null {
  if (
    typeof value !== "string" ||
    !value.startsWith("Second-opinion decision brief\n\n")
  )
    return null;
  const fields = labels.map((label, index) => {
    const start = value.indexOf(label + ":\n");
    const end =
      index + 1 < labels.length
        ? value.indexOf("\n\n" + labels[index + 1] + ":\n", start)
        : value.length;
    return start < 0 || end < 0
      ? ""
      : value.slice(start + label.length + 2, end).trim();
  });
  if (!fields[0] || !fields[2]) return null;
  return {
    currentPlan: fields[0],
    priorities: fields[1].split("; ").filter(Boolean),
    questions: fields[2],
    records: fields[3].split("; ").filter(Boolean),
  };
}
