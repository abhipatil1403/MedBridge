/** Public contact only; never include patient records in a prefilled message. */
export function careWhatsAppUrl(name?: string) {
  const number = (process.env.NEXT_PUBLIC_CARE_WHATSAPP || "919011019161").replace(/\D/g, "");
  return /^[1-9]\d{7,14}$/.test(number)
    ? `https://wa.me/${number}?text=${encodeURIComponent(name ? `Hello MedBridge, I am ${name.slice(0, 100)}. I am signed in to the MedBridge portal and need help planning my care.` : "Hello MedBridge, I need help planning my care. Could your care team guide me?")}`
    : null;
}
