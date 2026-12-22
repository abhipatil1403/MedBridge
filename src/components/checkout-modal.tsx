"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionLabel } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { useState } from "react";
import { EditorialDialog } from "./editorial-dialog";
import { PriceDisplay } from "./price-display";
interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "tier_upgrade" | "teleconsult";
  caseId?: string;
  targetTier?: "Assisted" | "Concierge";
  doctor?: {
    id: string;
    full_name: string;
    specialty: string;
    teleconsult_fee_usd?: number | null;
  };
  customAmountUsd?: number;
  onSuccess?: (receipt: any) => void;
}

export function CheckoutModal({
  isOpen,
  onClose,
  mode,
  caseId,
  targetTier = "Assisted",
  doctor,
  customAmountUsd,
  onSuccess,
}: CheckoutModalProps) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [tier, setTier] = useState(targetTier);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const amount =
    mode === "tier_upgrade"
      ? tier === "Concierge"
        ? 499
        : 99
      : (customAmountUsd ?? doctor?.teleconsult_fee_usd);
  return (
    <EditorialDialog
      open={isOpen}
      onClose={onClose}
      busy={busy}
      title={saved ? "Request saved" : "Request care support"}
    >
      {saved ? (
        <p role="status" className="text-slate-500">
          <UiCopy value="Your care team will confirm the scope and payment arrangements in your case timeline."/>
        </p>
      ) : (
        <form
          className="space-y-6"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            setError("");
            try {
              const response = await fetch(
                mode === "tier_upgrade"
                  ? "/api/cases/upgrade-tier"
                  : "/api/cases/messages",
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(
                    mode === "tier_upgrade"
                      ? { caseId, tier }
                      : {
                          caseId,
                          text:
                            "Please coordinate payment for a consultation with " +
                            (doctor?.full_name || "my specialist") +
                            ".",
                        },
                  ),
                },
              );
              const data = await response.json();
              if (!response.ok)
                throw new Error(data.error || "Could not save request");
              setSaved(true);
              onSuccess?.({ status: "requested", tier });
            } catch (e) {
              setError(e instanceof Error ? e.message : "Try again");
            } finally {
              setBusy(false);
            }
          }}
        >
          {mode === "tier_upgrade" && (
            <fieldset className="divide-y divide-slate-200/70 border-y border-slate-200/80">
              <legend className="mb-3 text-sm text-slate-500">
                <UiCopy value="Coordination plan"/>
              </legend>
              {(["Assisted", "Concierge"] as const).map((t) => (
                <label
                  key={t}
                  className="flex items-center justify-between py-5 text-sm"
                >
                  <span className="flex gap-3">
                    <input
                      type="radio"
                      name="tier"
                      checked={tier === t}
                      onChange={() => setTier(t)}
                    />
                    {t}
                  </span>
                  <PriceDisplay
                    amountUsd={t === "Assisted" ? 99 : 499}
                    size="sm"
                  />
                </label>
              ))}
            </fieldset>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">
              {mode === "tier_upgrade"
                ? uiLabel("Published coordination fee")
                : uiLabel("Consultation fee")}
            </span>
            {amount != null ? (
              <PriceDisplay amountUsd={amount} size="sm" />
            ) : (
              "Confirm with provider"
            )}
          </div>
          <p className="text-sm text-slate-500">
            <UiCopy value="The care team confirms charges and payment instructions. Submitting this request does not charge a card."/>
          </p>
          {error && (
            <FeedbackMessage
              role="alert"
              className="text-sm text-red-700"
            >
              {error}
            </FeedbackMessage>
          )}
          <button
            disabled={busy || !caseId}
            className="editorial-button w-full"
          >
            <ActionLabel>{busy ? uiLabel("Saving…") : uiLabel("Request coordination →")}</ActionLabel>
          </button>
          {!caseId && (
            <p className="text-sm text-slate-500">
              <UiCopy value="Open a case to request support."/>
            </p>
          )}
        </form>
      )}
    </EditorialDialog>
  );
}
