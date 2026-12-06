export const workSections = {
  care: "Care plan & next steps",
  support: "Support & resolutions",
  availability: "Availability",
  intake: "Patient intake",
  caregivers: "Family access",
  sharing: "Report sharing history",
  credentials: "Provider credentials",
  finance: "Payments & obligations",
  services: "Service bookings",
  operations: "Exceptions & performance",
  privacy: "Privacy requests",
  team: "Hospital team permissions",
} as const;
export type WorkSection = keyof typeof workSections;
