"use client";

import type { LucideIcon } from "./ui-icons";
import {
  CalendarDays, Calculator, Building2, Stethoscope, HelpCircle, CreditCard,
  Users, History, Lock, PhoneCall, Truck, HeartPulse, UserCheck, Copy,
  TrendingUp, List, MapPin, Clock, Award, LayoutDashboard, Settings, Layers,
  Handshake, Bot, ClipboardCheck, Mail, UserCircle,
  CaseFolder, ReportVault, VisaPassport, CompareOptions, FlightsStays, CarePlan,
  PatientIntake, PrivacyRequests, QuoteRequests, BusinessServices, AccountRequests,
  TeamPermissions,
} from "./ui-icons";
import { createAssetIcon } from "./ui-icon";

// The same task retains its supplied artwork across all roles.
const BookOpen = createAssetIcon("BookOpen", "book-open");

export const workspaceNavIcons: Record<string, LucideIcon> = {
  "My cases": CaseFolder, Cases: CaseFolder,
  "My report vault": ReportVault,
  Appointments: CalendarDays,
  "Visa & travel": VisaPassport, "Visa letters": Mail,
  "Cost planner": Calculator, "Compare options": CompareOptions,
  "Flights & stays": FlightsStays,
  Hospitals: Building2, "Hospital details": Building2,
  "Hospital directory": Building2, "Hospitals & providers": Building2,
  Specialists: Stethoscope,
  "Care plan & next steps": CarePlan, "Care journey": HeartPulse, "Care operations": LayoutDashboard, "Task inbox": List, "Service desk": ClipboardCheck,
  "Support & resolutions": HelpCircle,
  "Payments & obligations": CreditCard,
  "Patient intake": PatientIntake, "Family access": Users,
  "Sharing history": History, "Privacy requests": PrivacyRequests,
  "Account security": Lock, "Call intake": PhoneCall, Transport: Truck,
  Treatments: HeartPulse, "Treatment directory": HeartPulse,
  "Treatments & prices": HeartPulse, "Quote requests": QuoteRequests,
  "Account requests": AccountRequests, "Profile reviews": UserCheck,
  "Outcome claims": TrendingUp, "Duplicate profiles": Copy,
  "My assignments": List, "My business & services": BusinessServices,
  "Hospital locations": MapPin, "Service bookings": CalendarDays,
  Availability: Clock, Credentials: Award, "Team permissions": TeamPermissions,
  "Exceptions & performance": LayoutDashboard,
  "Overview & settings": Settings, "Partner listings": Handshake,
  "Agent operations": Bot, "External integrations": Layers, Accounts: Users, "Hospital catalogue": BookOpen,
  "Partner applications": ClipboardCheck,
};

export function workspaceNavIcon(label: string) {
  return workspaceNavIcons[label] || UserCircle;
}
