export function inquiryMatch(
  input: { email?: string; phone?: string; patient_name?: string },
  candidate: { email?: string; phone?: string; name?: string },
) {
  const email = (s?: string) => (s || "").trim().toLowerCase();
  const phone = (s?: string) => (s || "").replace(/[^0-9]/g, "");
  if (email(input.email) && email(input.email) === email(candidate.email))
    return {
      score: 95,
      reason:
        "Exact account email match; staff must verify patient identity and the care episode.",
    };
  if (
    phone(input.phone).length >= 10 &&
    phone(input.phone) === phone(candidate.phone)
  )
    return {
      score: 90,
      reason:
        "Exact full phone number match; shared family numbers require identity review.",
    };
  if (
    input.patient_name &&
    input.patient_name.trim().toLowerCase() ===
      candidate.name?.trim().toLowerCase()
  )
    return {
      score: 30,
      reason: "Name-only similarity is insufficient to merge patient records.",
    };
  return { score: 0, reason: "No exact identity match." };
}
