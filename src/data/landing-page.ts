import { slugifyTreatment } from "@/lib/treatment-benchmarks";
export const destinations = [
  {
    slug: "delhi",
    name: "New Delhi",
    city: "Delhi",
    caption: "A connected starting point for your care journey.",
    landmark: "India Gate with New Delhi's leafy avenues, warm morning light",
  },
  {
    slug: "gurgaon",
    name: "Gurgaon",
    city: "Gurgaon",
    caption: "Hospital options close to Delhi's international airport.",
    landmark: "Gurgaon's contemporary skyline and green urban spaces",
  },
  {
    slug: "mumbai",
    name: "Mumbai",
    city: "Mumbai",
    caption: "Explore specialists and hospitals on the west coast.",
    landmark: "Gateway of India beside Mumbai harbour, golden morning light",
  },
  {
    slug: "chennai",
    name: "Chennai",
    city: "Chennai",
    caption: "Compare your hospital options in southern India.",
    landmark: "Chennai's Marina Beach with an elegant coastal city view",
  },
  {
    slug: "bangalore",
    name: "Bangalore",
    city: "Bangalore",
    caption: "Plan treatment and a stay in India's garden city.",
    landmark: "Bangalore's Vidhana Soudha with landscaped greenery",
  },
  {
    slug: "hyderabad",
    name: "Hyderabad",
    city: "Hyderabad",
    caption: "Find hospital care and plan the details of your visit.",
    landmark: "Charminar and Hyderabad's historic cityscape in soft daylight",
  },
] as const;

export const procedureCategories = [
  {
    slug: "knee-replacement",
    category: "Orthopaedics",
    tone: "sand",
    name: "Knee replacement",
    search: "Knee Replacement",
    pattern: /knee.*replacement/i,
    icon: "Bone",
  },
  {
    slug: "hip-replacement",
    category: "Orthopaedics",
    tone: "sand",
    name: "Hip replacement",
    search: "Hip Replacement",
    pattern: /hip.*replacement/i,
    icon: "Accessibility",
  },
  {
    slug: "cardiac-bypass",
    category: "Cardiology",
    tone: "rose",
    name: "Cardiac bypass",
    search: "CABG",
    pattern: /cabg|coronary.*bypass/i,
    icon: "HeartPulse",
  },
  {
    slug: "cancer-treatment",
    category: "Oncology",
    tone: "lavender",
    name: "Cancer treatment",
    search: "Oncology",
    pattern: /oncolog|cancer|tumou?r/i,
    icon: "Ribbon",
  },
  {
    slug: "liver-transplant",
    category: "Transplant care",
    tone: "sage",
    name: "Liver transplant",
    search: "Liver Transplant",
    pattern: /liver.*transplant/i,
    icon: "Activity",
  },
  {
    slug: "kidney-transplant",
    category: "Transplant care",
    tone: "sage",
    name: "Kidney transplant",
    search: "Kidney Transplant",
    pattern: /kidney.*transplant|renal.*transplant/i,
    icon: "ShieldPlus",
  },
  {
    slug: "spine-surgery",
    category: "Spinal care",
    tone: "blue",
    name: "Spine surgery",
    search: "Spine",
    pattern: /spine|spinal/i,
    icon: "PersonStanding",
  },
  {
    slug: "ivf",
    category: "Fertility care",
    tone: "rose",
    name: "IVF & fertility",
    search: "IVF",
    pattern: /ivf|fertility/i,
    icon: "Baby",
  },
] as const;

// Seeded editorial examples. These are deliberately separate from real patient records.
export const recoveryStories = [
  {
    id: "a-new-routine",
    name: "A new routine, closer to home.",
    initials: "AM",
    person: "Amina · illustrative journey",
    care: "Knee replacement",
    focus: "Rehabilitation & everyday movement",
    summary:
      "A patient compares hospital plans, travels with a family member and returns home with a discharge summary and a way to stay in touch with the care team.",
    milestones: [
      "Before travel: reports and hospital options in one place",
      "In India: appointments and arrival details coordinated",
      "Back home: recovery updates shared with the treating team",
    ],
  },
  {
    id: "clarity-before-a-decision",
    name: "Space to ask one more question.",
    initials: "DK",
    person: "Daniel · illustrative journey",
    care: "A written second opinion",
    focus: "Understanding the next step",
    summary:
      "Before deciding whether to travel, a patient shares existing reports and requests a written specialist opinion to discuss with their doctor at home.",
    milestones: [
      "Gather existing reports",
      "Request a specialist review",
      "Discuss the opinion with the local treating doctor",
    ],
  },
  {
    id: "care-across-borders",
    name: "The conversation continues.",
    initials: "FN",
    person: "Fatima · illustrative journey",
    care: "Cardiac care",
    focus: "Follow-up after returning home",
    summary:
      "A patient keeps hospital documents and follow-up questions together, using the same case workspace to reconnect with the care team after the trip ends.",
    milestones: [
      "Compare the hospital's itemised quote",
      "Keep discharge and follow-up records together",
      "Send questions and arrange further consultations when needed",
    ],
  },
] as const;

export type CatalogueCost = {
  treatment_name: string;
  specialty_name?: string | null;
  min_cost_usd: number | null;
};
export function procedureHighlights(costs: CatalogueCost[]) {
  return procedureCategories.map((category) => {
    const matches = costs.filter(
      (c) =>
        !/consult|second opinion/i.test(c.treatment_name) &&
        category.pattern.test(
          c.treatment_name + " " + (c.specialty_name || ""),
        ),
    );
    const priced = matches
      .filter(
        (c) =>
          Number.isFinite(Number(c.min_cost_usd)) && Number(c.min_cost_usd) > 0,
      )
      .sort((a, b) => Number(a.min_cost_usd) - Number(b.min_cost_usd));
    const exact = matches.find((c) => category.pattern.test(c.treatment_name));
    return {
      slug: category.slug,
      name: category.name,
      icon: category.icon,
      category: category.category,
      tone: category.tone,
      href: exact
        ? "/treatments/" + slugifyTreatment(exact.treatment_name)
        : "/hospitals?search=" + encodeURIComponent(category.search),
      fromUsd: priced[0]?.min_cost_usd ?? null,
      estimateCount: matches.length,
    };
  });
}
