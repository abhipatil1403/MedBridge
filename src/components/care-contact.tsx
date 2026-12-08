"use client";
import { Plus } from "lucide-react";
import Image from "next/image";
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
  return <a className={`care-whatsapp-icon${compact ? " care-whatsapp-icon-compact" : ""}`} href={href} target="_blank" rel="noopener noreferrer" aria-label="Message us on WhatsApp" title="Message us on WhatsApp">
    <Image src="/images/whatsapp.webp" alt="" width={36} height={36} />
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
