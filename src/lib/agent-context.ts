const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function agentContextTarget(type: string, id: string) {
  if (!UUID.test(id)) return null;
  switch (type) {
    case "case":
      return { table: "cases", href: "/admin/operations/" + id };
    case "consultation":
      return { table: "teleconsultations", href: "/consultations/" + id };
    case "business":
      return { table: "partner_businesses", href: "/admin/partners" };
    case "partner_enquiry":
      return { table: "partner_service_enquiries", href: "/admin/partners" };
    default:
      return null;
  }
}
