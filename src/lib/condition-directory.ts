export type ConditionEntry = {
  slug: string;
  name: string;
  category: string;
  synonyms: string[];
  specialties: string[];
  relatedTreatments: { label: string; query: string }[];
  supportPaths: { label: string; href: string }[];
  summary: string;
  typicalDocuments: string[];
  disclaimer: string;
};

const DEFAULT_DISCLAIMER =
  "Navigation taxonomy only — not a medical diagnosis or treatment recommendation. A qualified specialist confirms the appropriate evaluation and care plan after reviewing your medical records.";

export const CONDITION_DIRECTORY: ConditionEntry[] = [
  {
    slug: "stroke-recovery",
    name: "Stroke recovery & neurorehabilitation",
    category: "Neurology & Rehab",
    synonyms: ["stroke", "cva", "neuro rehab", "neurorehabilitation", "paralysis rehabilitation", "post-stroke"],
    specialties: ["Neurology", "Neurosurgery", "Neurorehabilitation", "Physiotherapy"],
    relatedTreatments: [
      { label: "Neurorehabilitation", query: "neurorehabilitation" },
      { label: "Physiotherapy", query: "physiotherapy" },
      { label: "Occupational therapy", query: "occupational therapy" },
    ],
    supportPaths: [
      { label: "Neurorehabilitation overview", href: "/neuro-rehab" },
      { label: "Recovery packages", href: "/recovery-packages" },
      { label: "Second opinion", href: "/second-opinion" },
    ],
    summary: "Connect with neurology, rehabilitation medicine, physiotherapy and occupational therapy teams for post-stroke recovery planning.",
    typicalDocuments: ["Hospital discharge summary", "Brain CT / MRI report", "Current medication list", "Functional mobility notes"],
    disclaimer: DEFAULT_DISCLAIMER,
  },
  {
    slug: "knee-osteoarthritis",
    name: "Knee osteoarthritis & joint pain",
    category: "Orthopaedics",
    synonyms: ["knee replacement", "tkr", "arthritis knee", "joint replacement", "total knee arthroplasty"],
    specialties: ["Orthopaedics", "Orthopedics", "Joint Replacement", "Physiotherapy"],
    relatedTreatments: [
      { label: "Total knee replacement", query: "knee replacement" },
      { label: "Knee arthroscopy", query: "arthroscopy" },
      { label: "Physiotherapy", query: "physiotherapy" },
    ],
    supportPaths: [
      { label: "Compare treatments & costs", href: "/treatments" },
      { label: "Recovery packages", href: "/recovery-packages" },
      { label: "Video consultation", href: "/video-consult" },
    ],
    summary: "Explore orthopaedic hospitals, joint-replacement specialists and post-operative rehabilitation support options.",
    typicalDocuments: ["Standing knee X-rays", "MRI report (if available)", "Prior surgical or injection history", "Current medications"],
    disclaimer: DEFAULT_DISCLAIMER,
  },
  {
    slug: "coronary-artery-disease",
    name: "Coronary artery disease & bypass planning",
    category: "Cardiology & Cardiac Surgery",
    synonyms: ["cabg", "heart bypass", "angioplasty", "blocked arteries", "coronary bypass", "cad", "heart disease"],
    specialties: ["Cardiology", "Cardiac Surgery", "Cardiothoracic Surgery"],
    relatedTreatments: [
      { label: "Coronary artery bypass (CABG)", query: "bypass" },
      { label: "Angioplasty", query: "angioplasty" },
      { label: "Cardiac evaluation", query: "cardiac" },
    ],
    supportPaths: [
      { label: "Compare treatments & costs", href: "/treatments" },
      { label: "Second opinion", href: "/second-opinion" },
      { label: "Medical visa checklist", href: "/medical-visa" },
    ],
    summary: "Locate cardiology and cardiothoracic centres, review published packages and coordinate specialist review before travel.",
    typicalDocuments: ["Coronary angiography report & films", "Echocardiogram (Echo)", "Recent ECG", "Blood work & HbA1c"],
    disclaimer: DEFAULT_DISCLAIMER,
  },
  {
    slug: "hip-joint-disorders",
    name: "Hip arthritis & joint replacement",
    category: "Orthopaedics",
    synonyms: ["thr", "hip replacement", "avascular necrosis", "avn hip", "total hip arthroplasty"],
    specialties: ["Orthopaedics", "Orthopedics", "Joint Replacement"],
    relatedTreatments: [
      { label: "Total hip replacement", query: "hip replacement" },
      { label: "Physiotherapy", query: "physiotherapy" },
    ],
    supportPaths: [
      { label: "Compare treatments & costs", href: "/treatments" },
      { label: "Recovery packages", href: "/recovery-packages" },
    ],
    summary: "Find orthopaedic teams experienced in hip evaluation, replacement procedures and structured mobility follow-up.",
    typicalDocuments: ["Pelvis/hip X-ray or MRI", "Bone density or lab reports", "Previous surgery notes"],
    disclaimer: DEFAULT_DISCLAIMER,
  },
  {
    slug: "chronic-kidney-disease",
    name: "Chronic kidney disease & transplant care",
    category: "Nephrology & Urology",
    synonyms: ["ckd", "kidney failure", "renal transplant", "kidney transplant", "dialysis"],
    specialties: ["Nephrology", "Urology", "Transplant"],
    relatedTreatments: [
      { label: "Kidney transplant", query: "kidney transplant" },
      { label: "Dialysis coordination", query: "dialysis" },
    ],
    supportPaths: [
      { label: "Second opinion", href: "/second-opinion" },
      { label: "Medical visa checklist", href: "/medical-visa" },
    ],
    summary: "Browse nephrology and transplant hospitals and review documentation requirements for international evaluation.",
    typicalDocuments: ["Renal function tests (creatinine, eGFR)", "Ultrasound / CT report", "Dialysis summary (if active)", "Donor records where applicable"],
    disclaimer: DEFAULT_DISCLAIMER,
  },
  {
    slug: "liver-disease",
    name: "Advanced liver disease & hepatology",
    category: "Hepatology & Transplant",
    synonyms: ["cirrhosis", "hepatic transplant", "liver transplant", "liver failure", "hepatology"],
    specialties: ["Hepatology", "Gastroenterology", "Transplant", "Surgical Gastroenterology"],
    relatedTreatments: [
      { label: "Liver transplant", query: "liver transplant" },
      { label: "Hepatology evaluation", query: "liver" },
    ],
    supportPaths: [
      { label: "Second opinion", href: "/second-opinion" },
      { label: "Travel concierge", href: "/travel-concierge" },
    ],
    summary: "Connect with hepatology and multi-disciplinary transplant departments across India for specialist assessment.",
    typicalDocuments: ["Liver function tests (LFT)", "Triphasic CT / MRI abdomen", "Viral markers & coagulation profile", "Endoscopy notes"],
    disclaimer: DEFAULT_DISCLAIMER,
  },
  {
    slug: "spinal-disc-disorders",
    name: "Spinal disc herniation & spine care",
    category: "Spine & Neurosurgery",
    synonyms: ["slip disc", "sciatica", "spine surgery", "spinal fusion", "lumbar disc", "cervical disc"],
    specialties: ["Spine Surgery", "Neurosurgery", "Orthopaedics", "Orthopedics"],
    relatedTreatments: [
      { label: "Spine surgery", query: "spine" },
      { label: "Discectomy / decompression", query: "disc" },
      { label: "Physiotherapy", query: "physiotherapy" },
    ],
    supportPaths: [
      { label: "Second opinion", href: "/second-opinion" },
      { label: "Video consultation", href: "/video-consult" },
    ],
    summary: "Discover spine and neurosurgery departments alongside non-surgical rehabilitation and second-opinion pathways.",
    typicalDocuments: ["Spine MRI report & images", "Neurology exam notes", "Pain history & prior treatments"],
    disclaimer: DEFAULT_DISCLAIMER,
  },
  {
    slug: "cancer-care",
    name: "Oncology & multi-disciplinary cancer care",
    category: "Oncology",
    synonyms: ["cancer", "tumor", "oncology", "chemotherapy", "radiation therapy", "breast cancer", "surgical oncology"],
    specialties: ["Oncology", "Medical Oncology", "Surgical Oncology", "Radiation Oncology"],
    relatedTreatments: [
      { label: "Surgical oncology", query: "oncology" },
      { label: "Radiation therapy", query: "radiation" },
      { label: "Chemotherapy planning", query: "chemotherapy" },
    ],
    supportPaths: [
      { label: "Second opinion", href: "/second-opinion" },
      { label: "Compare treatments & costs", href: "/treatments" },
    ],
    summary: "Locate medical, surgical and radiation oncology teams for coordinated staging review and multi-disciplinary planning.",
    typicalDocuments: ["Biopsy / histopathology & IHC report", "PET-CT / CT / MRI staging scans", "Tumor markers", "Prior chemo or radiation summaries"],
    disclaimer: DEFAULT_DISCLAIMER,
  },
  {
    slug: "heart-valve-disease",
    name: "Heart valve disease",
    category: "Cardiology & Cardiac Surgery",
    synonyms: ["valve replacement", "mitral valve", "aortic valve", "tavr", "tavi"],
    specialties: ["Cardiology", "Cardiac Surgery", "Cardiothoracic Surgery"],
    relatedTreatments: [
      { label: "Heart valve replacement", query: "valve" },
      { label: "Cardiac evaluation", query: "cardiac" },
    ],
    supportPaths: [
      { label: "Second opinion", href: "/second-opinion" },
      { label: "Compare treatments & costs", href: "/treatments" },
    ],
    summary: "Find cardiac surgery and structural heart programmes for imaging review and treatment options.",
    typicalDocuments: ["Echocardiogram (Echo / TEE)", "Cardiac CT or angiography", "Recent lab results & ECG"],
    disclaimer: DEFAULT_DISCLAIMER,
  },
  {
    slug: "fertility-ivf",
    name: "Fertility evaluation & assisted reproduction",
    category: "Fertility & Women's Health",
    synonyms: ["ivf", "in vitro fertilization", "in vitro fertilisation", "fertility", "icsi"],
    specialties: ["Fertility", "IVF", "Gynaecology", "Gynecology", "Reproductive Medicine"],
    relatedTreatments: [
      { label: "IVF planning", query: "ivf" },
      { label: "Fertility evaluation", query: "fertility" },
    ],
    supportPaths: [
      { label: "Video consultation", href: "/video-consult" },
      { label: "Travel concierge", href: "/travel-concierge" },
    ],
    summary: "Browse fertility specialists and women's health centres to review eligibility, timelines and travel coordination.",
    typicalDocuments: ["Hormone profile (AMH, FSH, LH, TSH)", "Pelvic ultrasound", "Prior cycle summaries where applicable"],
    disclaimer: DEFAULT_DISCLAIMER,
  },
];

export function getConditionBySlug(slug: string) {
  return CONDITION_DIRECTORY.find((c) => c.slug === slug) || null;
}

export function searchConditions(query: string) {
  const q = String(query || "").toLowerCase().trim();
  if (!q) return CONDITION_DIRECTORY;
  return CONDITION_DIRECTORY.filter((c) => {
    const haystack = [c.name, c.category, c.summary, ...c.synonyms, ...c.specialties]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q) || c.synonyms.some((s) => q.includes(s.toLowerCase()));
  });
}

export function matchConditionFromText(text: string) {
  const q = String(text || "").toLowerCase().trim();
  if (!q) return null;
  return (
    CONDITION_DIRECTORY.find(
      (c) =>
        q.includes(c.name.toLowerCase()) ||
        c.synonyms.some((s) => s.length >= 3 && q.includes(s.toLowerCase())),
    ) || null
  );
}
