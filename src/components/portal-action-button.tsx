"use client";
import type { ButtonHTMLAttributes } from "react";
import {
  openPortalAction,
  type PortalAction,
  type PortalActionDetails,
} from "@/lib/portal-actions";

export function PortalActionButton({
  action,
  details,
  children,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  action: PortalAction;
  details?: PortalActionDetails;
}) {
  return (
    <button
      {...props}
      type="button"
      aria-haspopup="dialog"
      onClick={() => openPortalAction(action, details)}
    >
      {children}
    </button>
  );
}
