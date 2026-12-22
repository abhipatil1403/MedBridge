"use client";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Users,
  ShieldCheck,
  FileCheck2,
  Building2,
  Truck,
  Lock,
} from "@/components/ui-icons";
import type { UserRole } from "@/types/database";
import { EditorialDialog } from "./editorial-dialog";
interface RoleOption {
  role: UserRole;
  label: string;
  name: string;
  portalLink: string;
  icon: any;
  color: string;
}

const ROLES: RoleOption[] = [
  {
    role: "patient",
    label: "Patient",
    name: "Amara Al-Mansoor (UAE)",
    portalLink: "/patient/cases",
    icon: User,
    color: "bg-emerald-600",
  },
  {
    role: "coordinator",
    label: "Care Coordinator",
    name: "Priya Sharma (Care Team)",
    portalLink: "/ops/cases",
    icon: Users,
    color: "bg-blue-600",
  },
  {
    role: "case_manager",
    label: "Case Manager",
    name: "Dr. Vikram Malhotra",
    portalLink: "/ops/cases",
    icon: ShieldCheck,
    color: "bg-indigo-600",
  },
  {
    role: "compliance_reviewer",
    label: "Compliance Reviewer",
    name: "Ananya Sengupta",
    portalLink: "/compliance",
    icon: FileCheck2,
    color: "bg-amber-600",
  },
  {
    role: "provider_owner",
    label: "Hospital Provider",
    name: "Dr. Rajesh BLK",
    portalLink: "/provider",
    icon: Building2,
    color: "bg-teal-600",
  },
  {
    role: "local_partner",
    label: "Ground Partner",
    name: "Delhi Mobility Logistics",
    portalLink: "/partner",
    icon: Truck,
    color: "bg-purple-600",
  },
  {
    role: "admin",
    label: "Platform Admin",
    name: "Siddharth Nambiar",
    portalLink: "/admin",
    icon: Lock,
    color: "bg-rose-600",
  },
];

export function DemoRoleSwitcher() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-full border border-slate-200/80 bg-white px-4 py-2 text-sm"
      >
        <UiCopy value="Switch demo role"/>
      </button>
      <EditorialDialog
        open={open}
        onClose={() => setOpen(false)}
        busy={busy}
        title="Demo workspaces"
      >
        {error && (
          <FeedbackMessage
            role="alert"
            className="mb-4 text-sm text-red-700"
          >
            {error}
          </FeedbackMessage>
        )}
        <div className="divide-y divide-slate-200/70">
          {ROLES.map((r) => (
            <button
              key={r.role}
              disabled={busy}
              className="flex w-full items-center justify-between py-4 text-sm"
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  const response = await fetch("/api/auth/demo-switch", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ role: r.role }),
                  });
                  const data = await response.json();
                  if (!response.ok)
                    throw new Error(data.error || "Role switch unavailable");
                  setOpen(false);
                  window.dispatchEvent(new Event("medbridge_auth_changed"));
                  router.push(r.portalLink);
                  router.refresh();
                } catch (e) {
                  setError(
                    e instanceof Error ? e.message : "Role switch unavailable",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              {r.label}
              <span className="text-[#0B5C4C]"><UiCopy value="Open"/> <ActionArrow /></span>
            </button>
          ))}
        </div>
      </EditorialDialog>
    </>
  );
}
