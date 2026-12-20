import { parseAssessmentScores } from "./operations-metrics";

export type RehabTemplate = {
  id: string;
  label: string;
  category: string;
  note: string;
  defaultPainMax: number;
  defaultMobilityMin: number;
};

// Editable starting templates only. Clinicians must tailor and approve every patient plan.
export const REHAB_TEMPLATES: RehabTemplate[] = [
  {
    id: "knee_recovery",
    label: "Post-knee replacement mobility (starter template)",
    category: "Orthopaedics",
    note: "Editable clinician starter: ankle pumps, seated heel slides, assisted walking per surgeon weight-bearing guidance, ice after sessions. Review wound/swelling if symptoms worsen.",
    defaultPainMax: 8,
    defaultMobilityMin: 2,
  },
  {
    id: "hip_recovery",
    label: "Post-hip replacement mobility (starter template)",
    category: "Orthopaedics",
    note: "Editable clinician starter: ankle circles, gentle isometric holds, precaution-safe transfers and progressive walking as cleared by the treating surgeon.",
    defaultPainMax: 8,
    defaultMobilityMin: 2,
  },
  {
    id: "stroke_neuro",
    label: "Post-stroke neurorehabilitation (starter template)",
    category: "Neurology & Rehab",
    note: "Editable clinician starter: supervised balance/transfer practice, upper-limb task repetition, speech/occupational exercises tailored by therapist assessment. Stop and notify care team for new weakness or dizziness.",
    defaultPainMax: 7,
    defaultMobilityMin: 2,
  },
  {
    id: "cardiac_phase",
    label: "Cardiac recovery walking plan (starter template)",
    category: "Cardiology",
    note: "Editable clinician starter: graded low-intensity walking intervals as cleared by cardiology, breathing exercises and daily rest monitoring. Seek urgent care for chest pain or breathlessness.",
    defaultPainMax: 6,
    defaultMobilityMin: 3,
  },
  {
    id: "spine_recovery",
    label: "Post-spine surgery gentle recovery (starter template)",
    category: "Spine",
    note: "Editable clinician starter: short frequent walks, posture awareness, avoid twisting/lifting until cleared by spine surgeon.",
    defaultPainMax: 8,
    defaultMobilityMin: 2,
  },
];

export type RehabThreshold = {
  painMax: number | null;
  mobilityMin: number | null;
};

export function formatRehabThreshold(threshold: RehabThreshold): string {
  const parts: string[] = [];
  if (
    threshold.painMax !== null &&
    Number.isInteger(threshold.painMax) &&
    threshold.painMax >= 1 &&
    threshold.painMax <= 10
  ) {
    parts.push(`pain>=${threshold.painMax}`);
  }
  if (
    threshold.mobilityMin !== null &&
    Number.isInteger(threshold.mobilityMin) &&
    threshold.mobilityMin >= 0 &&
    threshold.mobilityMin <= 9
  ) {
    parts.push(`mobility<=${threshold.mobilityMin}`);
  }
  return parts.length ? `[Threshold: ${parts.join(" ")}]` : "";
}

export function parseRehabThreshold(note: string | null | undefined): RehabThreshold {
  const source = String(note || "");
  const painMatch = source.match(/\[Threshold:[^\]]*pain>=(\d{1,2})/i);
  const mobMatch = source.match(/\[Threshold:[^\]]*mobility<=(\d{1,2})/i);
  const painMax = painMatch ? Number(painMatch[1]) : null;
  const mobilityMin = mobMatch ? Number(mobMatch[1]) : null;
  return {
    painMax: painMax !== null && painMax >= 1 && painMax <= 10 ? painMax : null,
    mobilityMin: mobilityMin !== null && mobilityMin >= 0 && mobilityMin <= 9 ? mobilityMin : null,
  };
}

export function evaluateRehabAlert(
  assessmentLabel: string,
  programmeNote: string | null | undefined,
): { triggered: boolean; reasons: string[]; threshold: RehabThreshold } {
  const threshold = parseRehabThreshold(programmeNote);
  const scores = parseAssessmentScores(assessmentLabel);
  if (!scores) return { triggered: false, reasons: [], threshold };
  const [pain, mobility] = scores;
  const reasons: string[] = [];
  if (threshold.painMax !== null && pain >= threshold.painMax) {
    reasons.push(`pain ${pain}/10 reached review threshold (>=${threshold.painMax})`);
  }
  if (threshold.mobilityMin !== null && mobility <= threshold.mobilityMin) {
    reasons.push(`mobility ${mobility}/10 reached review threshold (<=${threshold.mobilityMin})`);
  }
  return { triggered: reasons.length > 0, reasons, threshold };
}
