export function mayManageConsultation(actor: any, c: any) {
  return (
    actor.role === "admin" ||
    (actor.role === "doctor" && actor.affiliated_doctor_id === c.doctor_id) ||
    (actor.role === "provider_owner" &&
      !!c.hospital_id &&
      actor.affiliated_hospital_id === c.hospital_id)
  );
}
export function mayReadConsultation(actor: any, c: any) {
  return (
    mayManageConsultation(actor, c) ||
    actor.id === c.patient_id ||
    ["coordinator", "case_manager"].includes(actor.role)
  );
}
export function mayJoinConsultation(actor: any, c: any) {
  return mayManageConsultation(actor, c) || actor.id === c.patient_id;
}
export function roomWindow(c: any, now = Date.now()) {
  if (
    c.consult_type !== "video_consult" ||
    c.status !== "confirmed" ||
    c.payment_status !== "paid"
  )
    return {
      open: false,
      reason:
        "Your appointment must be confirmed and payment verified before joining.",
    };
  const start = Date.parse(c.starts_at || c.confirmed_slot),
    end = start + (c.duration_minutes || 30) * 60_000;
  if (!Number.isFinite(start))
    return {
      open: false,
      reason: "The appointment time has not been confirmed.",
    };
  if (c.room_ended_at)
    return { open: false, reason: "This consultation has ended." };
  if (now < start - 15 * 60_000)
    return {
      open: false,
      reason: "The room opens 15 minutes before the scheduled appointment.",
    };
  if (now > end + 60 * 60_000)
    return {
      open: false,
      reason:
        "This appointment has ended. Contact your care team to arrange another visit.",
    };
  return { open: true, reason: "" };
}
