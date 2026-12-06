/** Administrative record suggestions only: never asks a patient to obtain a new test. */
const groups = [
  {
    match: /heart|cardiac|cardio|chest|cabg|bypass/i,
    title: "Heart & chest records",
    reports: [
      "Existing ECG, echocardiogram or cardiology reports",
      "Previous procedure or discharge summaries",
      "Current prescription or medicine list",
    ],
  },
  {
    match: /kidney|renal|nephro|dialysis|urolo/i,
    title: "Kidney & urinary care records",
    reports: [
      "Existing kidney function or urine test reports",
      "Available ultrasound / scan reports",
      "Dialysis or previous treatment summaries, if applicable",
    ],
  },
  {
    match: /knee|hip|joint|ortho|spine|bone|back/i,
    title: "Bone, joint & spine records",
    reports: [
      "Available X-ray, MRI or CT reports",
      "Orthopaedic assessment or previous procedure notes",
      "Current prescription and rehabilitation notes, if available",
    ],
  },
  {
    match: /cancer|oncol|tumou?r|chemo/i,
    title: "Cancer care records",
    reports: [
      "Existing pathology / biopsy reports",
      "Available scan reports",
      "Treatment summaries and current medicine list",
    ],
  },
  {
    match: /liver|hepato|gastro|digest/i,
    title: "Digestive & liver care records",
    reports: [
      "Available blood test or imaging reports",
      "Existing specialist assessment or endoscopy reports",
      "Previous treatment or discharge summaries",
    ],
  },
  {
    match: /fertil|ivf|gynae|gyne|pregnan/i,
    title: "Fertility & women's health records",
    reports: [
      "Existing specialist assessment and relevant test reports",
      "Available ultrasound reports",
      "Previous treatment summaries and current prescriptions",
    ],
  },
  {
    match: /neuro|brain|nerve|stroke/i,
    title: "Brain & nerve care records",
    reports: [
      "Existing neurology assessment",
      "Available MRI / CT or other investigation reports",
      "Previous treatment or discharge summaries",
    ],
  },
];
export function reportGuidance(condition: string) {
  return (
    groups.find((g) => g.match.test(condition)) || {
      title: "Useful records to share",
      reports: [
        "Your current diagnosis or treating doctor's care plan",
        "Relevant test or scan reports you already have",
        "Current prescriptions and previous treatment summaries",
      ],
    }
  );
}
export function reportRelevance(
  doc: {
    label: string;
    group_name: string;
    tags: string[];
    description: string;
  },
  condition: string,
) {
  const terms = condition
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 3);
  const text = [doc.label, doc.group_name, doc.description, ...doc.tags]
    .join(" ")
    .toLowerCase();
  return terms.filter((t) => text.includes(t)).length;
}
