"use client";
import { MessageCircle, Plus, ArrowUpRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { bookingIdentity } from "@/lib/booking-identity";
import { careWhatsAppUrl } from "@/lib/care-contact";
import { LandingInquiryButton } from "./landing-actions";
import { TranslatedText } from "./translated-text";

export function WhatsAppContact({ compact = false }: { compact?: boolean }) {
  const [name, setName] = useState<string>();
  useEffect(() => {
    let alive = true;
    const update = () => { void bookingIdentity().then((actor) => {
      if (alive) setName(actor?.full_name || undefined);
    }).catch(() => { if (alive) setName(undefined); }); };
    update();
    window.addEventListener("medbridge_auth_changed", update);
    return () => { alive = false; window.removeEventListener("medbridge_auth_changed", update); };
  }, []);
  const href = careWhatsAppUrl(name);
  if (!href) return null;
  return <a className={compact ? "care-whatsapp-link" : "care-whatsapp-button"} href={href} target="_blank" rel="noopener noreferrer">
    <MessageCircle size={19} strokeWidth={1.35} aria-hidden="true" />
    <TranslatedText text="Message us on WhatsApp" />
    <ArrowUpRight size={16} aria-hidden="true" />
  </a>;
}

export function PublicEnquiryRail() {
  const path = usePathname();
  if (/^\/(?:api|login|signup|register|auth|profile|workspace|ai|consultations|patient|ops|provider|compliance|partner|admin|portal)(?:\/|$)/.test(path)) return null;
  return <aside className="care-enquiry-rail" aria-label="Contact the care team">
    <LandingInquiryButton><Plus size={18} aria-hidden="true" /><TranslatedText text="Enquire now" /></LandingInquiryButton>
    <WhatsAppContact compact />
  </aside>;
}
