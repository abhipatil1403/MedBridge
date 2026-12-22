"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { bookingIdentity } from "@/lib/booking-identity";
import { careWhatsAppUrl } from "@/lib/care-contact";
import { TranslatedText } from "./translated-text";

export function WhatsAppContact({ compact = false, appearance = "icon" }: { compact?: boolean; appearance?: "icon" | "button" | "tab" | "text" }) {
  const {t:uiLabel}=useInterfaceLanguage();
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
  return <a className={appearance === "icon" ? `care-whatsapp-icon${compact ? " care-whatsapp-icon-compact" : ""}` : `care-whatsapp-${appearance}`} href={href} target="_blank" rel="noopener noreferrer" aria-label={uiLabel("Message us on WhatsApp")} title={uiLabel("Message us on WhatsApp")}>
    <Image src="/images/whatsapp.webp" alt="" width={36} height={36} />
    {appearance !== "icon" && <span><TranslatedText text={appearance === "tab" || appearance === "text" ? "WhatsApp us" : "Chat on WhatsApp"} /></span>}
  </a>;
}

export function PublicEnquiryRail() {
  const {t:uiLabel}=useInterfaceLanguage();
  const path = usePathname();
  if (/^\/(?:api|login|signup|register|auth|profile|workspace|ai|consultations|patient|ops|provider|compliance|partner|admin|portal)(?:\/|$)/.test(path)) return null;
  return <aside className="care-enquiry-rail" aria-label={uiLabel("Contact the care team")}>
    <WhatsAppContact appearance="tab" />
  </aside>;
}
