"use client";
import {OperationPicker} from "./extensions";
import {OperationForm} from "./operation-form";
import {TaskForm} from "./task-form";
import {DeskForm} from "./desk-form";
import { ActionArrow } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { useState } from "react";
import Link from "next/link";
import { HomeCardActions } from "./home-card-actions";
import { PriceDisplay } from "./price-display";
import { EditorialDialog } from "./editorial-dialog";
import { useLanguage } from "@/context/language-context";
import { DocumentPreviews } from "./document-previews";
import { AssistantActionForm } from "./assistant-action-form";
export function AiActionCards({
  messageId,
  cards,
  onAsk,
  onNavigate,
}: {
  cards: any[];
  messageId: string;
  onAsk: (text: string) => void;
  onNavigate: (href: string) => void;
}) {
  const { t } = useLanguage();
  const [accepted, setAccepted] = useState<string[]>([]);
  const [quote, setQuote] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  async function preview(path: string) {
    try {
      const r = await fetch("/api/vault/signed-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath: path }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      window.open(d.signedUrl, "_blank", "noopener,noreferrer");
    } catch {
      setNotice(t("The document could not be opened. Please try again."));
    }
  }
  return (
    <div className="ai-action-cards">
      {cards.map((c, i) => (
        <article
          className={`ai-action-card ai-card-${c.type}`}
          key={`${c.type}:${c.id || i}`}
        >
          {c.type==="operation_form"&&(c.choose?<OperationPicker kind={c.kind}/>:<OperationForm kind={c.kind} source={c.source}/>)}
          {c.type==="task_form"&&<div><strong>{c.route.kind} · {c.route.label}</strong><TaskForm action="create" route={c.route}/></div>}
          {c.type==="desk_action" && ["visa","claim","branch"].includes(c.category) &&
            <div>{c.label}<DeskForm category={c.category} source={c.source}/></div>}
          {c.type === "patient_action" && <AssistantActionForm card={c} messageId={messageId}/>}
          {c.type === "hospital" && (
            <>
              <p className="ai-card-kicker">
                {c.city} ·{" "}
                {(c.accreditations || []).join(" · ") ||
                  t("Accreditation not listed")}
              </p>
              <h3>{c.name}</h3>
              {c.specialties?.length > 0 && (
                <p className="ai-hospital-specialties">
                  {c.specialties.slice(0, 3).join(" · ")}
                </p>
              )}
              <p>
                {c.packages?.length
                  ? t("Published estimates available on the hospital profile.")
                  : t("Request an itemised hospital estimate.")}
              </p>
              <HomeCardActions
                id={c.id}
                type="hospital"
                name={c.name}
                slug={c.slug}
                city={c.city}
                accreditations={c.accreditations}
                compact
              />
              <button
                className="ai-text-button"
                onClick={() =>
                  onAsk(
                    `Start a care case and request a hospital quote from ${c.name} in ${c.city}.`,
                  )
                }
              >
                {t("Request quote")} <ActionArrow />
              </button>
            </>
          )}
          {c.type === "treatment" && (
            <>
              <p className="ai-card-kicker">{c.specialty}</p>
              <h3>{c.name}</h3>
              <p>{c.description}</p>
              <Link className="ai-text-button" href={`/treatments/${c.slug}`}>
                {t("Explore treatment")} <ActionArrow />
              </Link>
              <button
                className="ai-text-button"
                onClick={() => onAsk(`Find hospitals for ${c.name}.`)}
              >
                {t("Find hospitals")} <ActionArrow />
              </button>
            </>
          )}
          {c.type === "case" && (
            <>
              <p className="ai-card-kicker">{t("Your care case")}</p>
              <h3>{c.case_number}</h3>
              <p>{c.target_specialty}</p>
              <p>{String(c.stage).replace(/^\d+_/, "").replace(/_/g, " ")}</p>
              <button
                className="ai-text-button"
                onClick={() => onNavigate(c.href)}
              >
                {t("Open case")} <ActionArrow />
              </button>
            </>
          )}
          {c.type === "specialist" && (
            <>
              <p className="ai-card-kicker">{c.specialty}</p>
              <h3>{c.full_name}</h3>
              <p>
                {[c.hospital_affiliation_name, c.city]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {c.teleconsult_fee_usd != null && (
                <PriceDisplay amountUsd={c.teleconsult_fee_usd} />
              )}
              <HomeCardActions
                id={c.id}
                type="doctor"
                name={c.full_name}
                slug={c.slug}
                city={c.city}
                specialty={c.specialty}
                compact
              />
              <Link className="ai-text-button" href={`/doctors/${c.slug}`}>
                {t("Request a consultation")} <ActionArrow />
              </Link>
            </>
          )}
          {c.type === "navigation" && (
            <button
              className="ai-navigation-pill"
              onClick={() => onNavigate(c.href)}
            >
              {c.title} <ActionArrow />
            </button>
          )}
          {c.type === "create_case" && (
            <button
              className="ai-navigation-pill"
              onClick={() =>
                onAsk(
                  c.request ? "Start a care case for me. My request: " + c.request :
                    "Start a care case for me. Please ask for any missing treatment details.",
                )
              }
            >
              {t("Start a care case")} <ActionArrow />
            </button>
          )}
          {c.type === "handoff" && (
            <>
              <p className="ai-card-kicker">{t("Care team request")}</p>
              <h3>{c.case_number}</h3>
              <p>
                {t(
                  c.status === "claimed"
                    ? "A coordinator is handling your request."
                    : c.status === "resolved"
                      ? "Your request has been resolved."
                      : c.status === "unavailable"
                        ? "This request is no longer available."
                        : "Waiting for a coordinator to review your conversation.",
                )}
              </p>
              <p className="ai-small">
                {t("Requested")} {new Date(c.created_at).toLocaleString()}
              </p>
              <Link className="ai-text-button" href={c.href}>
                {t("Message your care team")} <ActionArrow />
              </Link>
              {typeof c.whatsappUrl === "string" &&
                /^https:\/\/wa\.me\/[1-9][0-9]{7,14}\?/.test(c.whatsappUrl) && (
                  <a
                    className="ai-text-button ml-4"
                    href={c.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("Open WhatsApp")} <ActionArrow external />
                  </a>
                )}
            </>
          )}
          {c.type === "quote" && (
            <>
              <p className="ai-card-kicker">{c.hospital}</p>
              <h3>{c.summary}</h3>
              <PriceDisplay amountUsd={c.amountUsd} />
              <p>
                {c.stayDays} {t("hospital days")}
              </p>
              <p>
                <strong>{t("Included")}:</strong>{" "}
                {(c.inclusions || []).join(" · ") ||
                  t("Ask the hospital to confirm.")}
              </p>
              <p>
                <strong>{t("Excluded")}:</strong>{" "}
                {(c.exclusions || []).join(" · ") ||
                  t("No exclusions listed; confirm with the hospital.")}
              </p>
              {c.adjustedTotalUsd === null && (
                <p className="ai-exclusion-note">
                  {t(
                    "An adjusted total cannot be confirmed until the hospital prices the exclusions.",
                  )}
                </p>
              )}
              {c.status === "accepted" || accepted.includes(c.id) ? (
                <p>{t("Accepted")}</p>
              ) : (
                c.canAccept && (
                  <button
                    className="ai-text-button"
                    onClick={() => {
                      setNotice("");
                      setQuote(c);
                    }}
                  >
                    {t("Review and accept quote")} <ActionArrow />
                  </button>
                )
              )}
            </>
          )}
          {c.type === "costs" && (
            <>
              <h3>{c.title}</h3>
              <p className="ai-small">{t(c.notice)}</p>
              <div className="ai-benchmark-list">
                {c.values.map((v: any) => (
                  <div key={v.name}>
                    <span>{t(v.name)}</span>
                    <strong>
                      {v.minConverted.toLocaleString()}–
                      {v.maxConverted.toLocaleString()} {c.currency}
                    </strong>
                  </div>
                ))}
              </div>
              <p className="ai-small">
                {t(
                  c.fxSource === "fallback_offline"
                    ? "Offline exchange-rate fallback."
                    : "Using the latest available platform exchange rates.",
                )}
              </p>
              <Link className="ai-text-button" href="/cost-comparison">
                {t("Open cost planner")} <ActionArrow />
              </Link>
            </>
          )}
          {c.type === "document" && (
            <>
              <h3>{c.name}</h3>
              <p>{t(c.notice)}</p>
              {c.text && (
                <section>
                  <header>{t("Extracted report text")}</header>
                  <p className="whitespace-pre-wrap">{c.text}</p>
                </section>
              )}
              {c.chatSessionId ? (
                <DocumentPreviews
                  files={[
                    {
                      id: c.id,
                      file_name: c.name,
                      url: `/api/ai/documents?sessionId=${c.chatSessionId}&documentId=${c.id}`,
                    },
                  ]}
                />
              ) : (
                <button
                  className="ai-text-button"
                  onClick={() => preview(c.storagePath)}
                >
                  {t("Open original report")} <ActionArrow />
                </button>
              )}
            </>
          )}
        </article>
      ))}
      {notice && (
        <FeedbackMessage role="status" className="ai-small">
          {notice}
        </FeedbackMessage>
      )}
      <EditorialDialog
        open={!!quote}
        onClose={() => !busy && setQuote(null)}
        title={t("Accept this hospital quote?")}
        busy={busy}
      >
        {quote && (
          <div className="space-y-4">
            {notice && (
              <FeedbackMessage role="alert" className="ai-inline-error" inline>
                {notice}
              </FeedbackMessage>
            )}
            <p>{quote.hospital}</p>
            <PriceDisplay amountUsd={quote.amountUsd} />
            <p className="text-sm text-slate-600">
              {t(
                "Review all inclusions and exclusions with the hospital before accepting. Acceptance confirms your selected treatment quote.",
              )}
            </p>
            <button
              className="editorial-button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const r = await fetch("/api/quotes/accept", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      quoteId: quote.id,
                      caseId: quote.caseId,
                    }),
                  });
                  const d = await r.json();
                  if (!r.ok) throw Error(d.error);
                  setAccepted((ids) => [...ids, quote.id]);
                  setQuote(null);
                  setNotice(t("Quote accepted. Your case has been updated."));
                } catch (e) {
                  setNotice(
                    e instanceof Error
                      ? e.message
                      : t("The quote could not be accepted."),
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t(busy ? "Accepting…" : "Confirm acceptance")}
            </button>
            <button
              className="ml-4 text-sm text-slate-500"
              disabled={busy}
              onClick={() => setQuote(null)}
            >
              {t("Cancel")}
            </button>
          </div>
        )}
      </EditorialDialog>
    </div>
  );
}
