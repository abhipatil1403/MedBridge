"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { FeedbackMessage } from "@/components/feedback";
import {
  TranslatedText,
  LocalizedInput,
  LocalizedTextarea,
} from "@/components/translated-text";
import { useEffect, useRef, useState } from "react";
import Link from "@/components/workspace-link";
import { submitInquiry } from "@/lib/report-upload";
import { EditorialDialog } from "./editorial-dialog";
import { usePathname } from "next/navigation";
import { CountrySelect } from "./country-fields";
import { ReportPicker } from "./report-picker";
import {
  clearPortalActionHash,
  portalActionFromHash,
} from "@/lib/portal-actions";
export interface QuoteModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  defaultProcedure?: string;
  defaultSpecialty?: string;
  defaultHospitalId?: string;
  defaultHospitalName?: string;
  defaultDoctorId?: string;
  defaultDoctorName?: string;
  defaultTier?: "Free" | "Assisted" | "Concierge";
}
export function QuoteModal(props: QuoteModalProps) {
  const {t:uiLabel}=useInterfaceLanguage();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<any>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<any>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [patientCountry, setPatientCountry] = useState(""),
    [patientProfile, setPatientProfile] = useState<any>(null),
    [identityReady, setIdentityReady] = useState(false),
    [condition, setCondition] = useState(""),
    [vaultIds, setVaultIds] = useState<string[]>([]),
    [saveToVault, setSaveToVault] = useState(false);
  useEffect(() => {
    if (!open || created) return;
    setPatientProfile(null);
    setIdentityReady(false);
    setPatientCountry("");
    setVaultIds([]);
    setSaveToVault(false);
    setCondition(target.procedure || "");
    const controller = new AbortController();
    fetch("/api/auth/current-user", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error("Your saved details could not be checked. Close this window and try again.");
        return response.json();
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        setIdentityReady(true);
        if (data?.profile?.role !== "patient" || controller.signal.aborted)
          return;
        const profile = data.profile;
        setPatientProfile(profile);
        setPatientCountry(profile.country_code || profile.country || "");
        for (const [name, value] of Object.entries({
          patientName: profile.full_name,
          patientEmail: profile.email,
          patientPhone: profile.phone,
          patientCountry: profile.country,
        })) {
          const input = formRef.current?.elements.namedItem(
            name,
          ) as HTMLInputElement | null;
          if (input && !input.value && typeof value === "string")
            input.value = value;
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [open, created]);
  const previousPath = useRef(pathname);
  useEffect(() => {
    if (props.isOpen !== undefined) return;
    if (previousPath.current !== pathname) {
      setOpen(false);
      previousPath.current = pathname;
    }
    const show = (e: Event) => {
      setTarget((e as CustomEvent).detail || {});
      setCreated(null);
      setError("");
      setOpen(true);
    };
    window.addEventListener("open_quote_modal", show);
    const fromHash = () => {
      if (portalActionFromHash(window.location.hash) === "inquiry") {
        show(
          new CustomEvent("open_quote_modal", {
            detail: { intent: "inquiry" },
          }),
        );
        clearPortalActionHash();
      }
    };
    window.addEventListener("hashchange", fromHash);
    fromHash();
    return () => {
      window.removeEventListener("open_quote_modal", show);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [props.isOpen, pathname]);
  useEffect(() => {
    if (props.isOpen !== undefined) {
      setOpen(props.isOpen);
      if (props.isOpen) {
        setCreated(null);
        setError("");
        setTarget({
          procedure: props.defaultProcedure,
          specialty: props.defaultSpecialty,
          hospitalId: props.defaultHospitalId,
          hospitalName: props.defaultHospitalName,
          doctorId: props.defaultDoctorId,
          doctorName: props.defaultDoctorName,
          tier: props.defaultTier,
        });
      }
    }
  }, [
    props.isOpen,
    props.defaultProcedure,
    props.defaultSpecialty,
    props.defaultHospitalId,
    props.defaultHospitalName,
    props.defaultDoctorId,
    props.defaultDoctorName,
    props.defaultTier,
  ]);
  if (!open) return null;
  const close = () => {
    setOpen(false);
    props.onClose?.();
  };
  return (
    <EditorialDialog
      open={open}
      onClose={close}
      busy={busy}
      title={
        created
          ? "Your case is ready."
          : target.intent === "inquiry"
            ? "New medical inquiry"
            : "Request a treatment quote"
      }
    >
      {(target.procedure || target.hospitalName || target.doctorName) && (
        <p className="mb-5 text-sm text-slate-500">
          {[target.procedure, target.hospitalName, target.doctorName]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      {created ? (
        <div className="space-y-6">
          <p className="text-xl font-semibold text-[#0B5C4C]">
            {created.caseNumber}
          </p>
          {created.documentWarning && (
            <FeedbackMessage role="alert">{created.documentWarning}</FeedbackMessage>
          )}
          <p className="text-base text-slate-500">
            <TranslatedText
              text={
                "Follow quotes, documents and appointments in your case tracker."
              }
            />
          </p>
          <Link
            href={"/patient/cases/" + created.caseId}
            onClick={close}
            className="inline-block rounded-full bg-[#0B5C4C] px-6 py-3 text-base font-medium text-white"
          >
            <TranslatedText text={"Open case tracker"} />
          </Link>
        </div>
      ) : (
        <form
          ref={formRef}
          className="inquiry-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            setError("");
            const data = new FormData(e.currentTarget);
            if (patientProfile) {
              data.set("patientName", patientProfile.full_name || "");
              data.set("patientEmail", patientProfile.email || "");
              data.set("patientPhone", patientProfile.phone || "");
              data.set("patientCountry", patientProfile.country || "");
            }
            data.set("vaultIds", JSON.stringify(vaultIds));
            data.set("saveToVault", saveToVault ? "yes" : "no");
            for (const [key, value] of Object.entries({
              procedureName: target.procedure,
              targetSpecialty: target.specialty,
              hospitalId: target.hospitalId,
              doctorId: target.doctorId,
              tier: target.tier,
            }))
              if (value) data.set(key, String(value));
            try {
              const result = await submitInquiry(data);
              setCreated(result);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Inquiry failed");
            } finally {
              setBusy(false);
            }
          }}
        >
          {error && (
            <FeedbackMessage
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </FeedbackMessage>
          )}
          {!identityReady && !error && (
            <p role="status" className="inquiry-saved-note"><UiCopy value="Checking your saved account details…"/></p>
          )}
          {[
            {
              name: "patientName",
              label: "Full name",
              type: "text",
              auto: "name",
            },
            {
              name: "patientEmail",
              label: "Email",
              type: "email",
              auto: "email",
            },
            {
              name: "patientPhone",
              label: "Phone",
              type: "tel",
              auto: "tel",
            },
          ].map((f) => (
            <label
              key={f.name}
              className="inquiry-half block text-sm font-medium text-slate-700"
            >
              <TranslatedText text={f.label || ""} />
              <LocalizedInput
                name={f.name}
                type={f.type}
                autoComplete={f.auto}
                required
                readOnly={!!patientProfile}
                disabled={!identityReady || !!patientProfile}
                aria-describedby={patientProfile ? "inquiry-saved-details" : undefined}
                className="inquiry-contact-field mt-2 w-full rounded-lg border border-slate-200/80 px-3 py-3 text-base"
              />
            </label>
          ))}
          <label className="inquiry-half block text-sm font-medium text-slate-700">
            <TranslatedText text={"Country"} />
            <div className="mt-2">
              <CountrySelect
                name="patientCountry"
                value={patientCountry}
                onChange={setPatientCountry}
                disabled={!identityReady || !!patientProfile}
              />
            </div>
          </label>
          {patientProfile && (
            <p id="inquiry-saved-details" className="inquiry-saved-note">
              <TranslatedText text="These details come from your saved account and are locked for this request." />
            </p>
          )}
          <label className="block text-sm font-medium text-slate-700">
            <TranslatedText text={"Treatment or question"} />
            <LocalizedTextarea
              name="notes"
              rows={3}
              required
              className="mt-2 w-full rounded-lg border border-slate-200/80 px-3 py-3 text-base"
              defaultValue={target.procedure || ""}
              onChange={(e) => setCondition(e.target.value)}
            />
          </label>
          <ReportPicker
            condition={[target.procedure, target.specialty, condition].join(
              " ",
            )}
            onFile={() => {}}
            selected={vaultIds}
            onSelect={setVaultIds}
            saveNew={saveToVault}
            onSaveNew={setSaveToVault}
          />
          <button
            disabled={busy || !identityReady}
            className="w-full rounded-full bg-[#0B5C4C] px-6 py-3 text-base font-medium text-white disabled:opacity-50"
          >
            {busy
              ? uiLabel("Creating case…")
              : target.intent === "inquiry"
                ? "Create medical inquiry"
                : "Create case & request quote"}
          </button>
        </form>
      )}
    </EditorialDialog>
  );
}
