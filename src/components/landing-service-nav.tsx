"use client";


import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { useEffect, useState } from "react";
import { FileHeart, MessagesSquare, Stethoscope, MapPin, Video, Activity, ShieldCheck } from "@/components/ui-icons";
import { TranslatedText } from "./translated-text";

const services = [
  { label: "Care plans", id: "care-plans", icon: FileHeart },
  { label: "Patient journeys", id: "patient-stories", icon: MessagesSquare },
  { label: "Second opinion", id: "second-opinion", icon: Stethoscope },
  { label: "Destinations", id: "destinations", icon: MapPin },
  { label: "Online consultations", id: "online-consultations", icon: Video },
  { label: "Procedures", id: "procedures", icon: Activity },
  { label: "Why MedBridge", id: "why-medbridge", icon: ShieldCheck },
  { label: "About us", id: "about-medbridge", icon: FileHeart },
];

export function LandingServiceNav() {
  const {t:uiLabel}=useInterfaceLanguage();
  const [active, setActive] = useState("");
  useEffect(() => {
    const sections = services.map(({ id }) => document.getElementById(id)).filter((section): section is HTMLElement => !!section);
    const update = () => {
      const current = sections.filter((section) => section.getBoundingClientRect().top <= 180).at(-1);
      setActive(current?.id || "");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <nav className="landing-section-nav" aria-label={uiLabel("Explore care services")}>
      <div className="container-custom">
        {services.map(({ label, id, icon: Icon }) => (
          <a href={`#${id}`} key={id} aria-current={active === id ? "location" : undefined}>
            <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
            <TranslatedText text={label} />
          </a>
        ))}
      </div>
    </nav>
  );
}
