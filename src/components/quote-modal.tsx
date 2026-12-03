"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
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
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<any>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<any>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const show = (e: Event) => {
      setTarget((e as CustomEvent).detail || {});
      setCreated(null);
      setError("");
      setOpen(true);
    };
    window.addEventListener("open_quote_modal", show);
    return () => window.removeEventListener("open_quote_modal", show);
  }, []);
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
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        setOpen(false);
        props.onClose?.();
      }
    };
    document.addEventListener("keydown", close);
    formRef.current?.querySelector("input")?.focus();
    return () => document.removeEventListener("keydown", close);
  }, [open, busy, props.onClose]);
  if (!open) return null;
  const close = () => {
    setOpen(false);
    props.onClose?.();
  };
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="inquiry-title"
        className="my-auto max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 sm:p-8"
      >
        <header className="mb-7 flex items-start justify-between gap-4">
          <div>
            <h2
              id="inquiry-title"
              className="text-2xl font-semibold text-[#0B1F3A]"
            >
              {created ? "Your case is ready." : "Request a treatment quote"}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {[target.procedure, target.hospitalName, target.doctorName]
                .filter(Boolean)
                .join(" · ") || "Tell us what you need."}
            </p>
          </div>
          <button disabled={busy} aria-label="Close inquiry" onClick={close}>
            <X className="h-5 w-5" />
          </button>
        </header>
        {created ? (
          <div className="space-y-6">
            <p className="text-xl font-semibold text-[#0B5C4C]">
              {created.caseNumber}
            </p>
            {created.documentWarning && (
              <p role="alert" className="text-sm text-amber-700">
                {created.documentWarning}
              </p>
            )}
            <p className="text-base text-slate-500">
              Follow quotes, documents and appointments in your case tracker.
            </p>
            <Link
              href={"/patient/cases/" + created.caseId}
              onClick={close}
              className="inline-block rounded-full bg-[#0B5C4C] px-6 py-3 text-base font-medium text-white"
            >
              Open case tracker
            </Link>
          </div>
        ) : (
          <form
            ref={formRef}
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              setBusy(true);
              setError("");
              const data = new FormData(e.currentTarget);
              for (const [key, value] of Object.entries({
                procedureName: target.procedure,
                targetSpecialty: target.specialty,
                hospitalId: target.hospitalId,
                doctorId: target.doctorId,
                tier: target.tier,
              }))
                if (value) data.set(key, String(value));
              try {
                const res = await fetch("/api/quotes/free-quote", {
                  method: "POST",
                  body: data,
                });
                const result = await res.json();
                if (!res.ok || !result.caseId)
                  throw new Error(result.error || "Inquiry failed");
                setCreated(result);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Inquiry failed");
              } finally {
                setBusy(false);
              }
            }}
          >
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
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
                className="block text-sm font-medium text-slate-700"
              >
                {f.label}
                <input
                  name={f.name}
                  type={f.type}
                  autoComplete={f.auto}
                  required
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-base"
                />
              </label>
            ))}
            <label className="block text-sm font-medium text-slate-700">
              Country
              <input
                name="patientCountry"
                autoComplete="country-name"
                required
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-base"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Treatment or question
              <textarea
                name="notes"
                rows={3}
                required
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-base"
                defaultValue={target.procedure || ""}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Reports{" "}
              <span className="font-normal text-slate-400">
                (optional, up to 20 MB)
              </span>
              <input
                type="file"
                name="file"
                accept=".pdf,.png,.jpg,.jpeg,.txt"
                className="mt-2 block w-full text-sm"
              />
            </label>
            <button
              disabled={busy}
              className="w-full rounded-full bg-[#0B5C4C] px-6 py-3 text-base font-medium text-white disabled:opacity-50"
            >
              {busy ? "Creating case…" : "Create case & request quote"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
