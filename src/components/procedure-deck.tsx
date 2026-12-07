"use client";

import { useId, useRef, useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import Link from "@/components/workspace-link";
import { TranslatedText } from "./translated-text";
import { ProcedureArtwork } from "./landing-artwork";
import { PriceDisplay } from "./price-display";
import type { procedureHighlights } from "@/data/landing-page";
import styles from "./procedure-deck.module.css";

type Procedure = ReturnType<typeof procedureHighlights>[number];
const descriptions: Record<string, string> = {
  "knee-replacement":
    "Find hospital options and ask for a personalised treatment quote.",
  "hip-replacement":
    "Find hospital options and ask for a personalised treatment quote.",
  "cardiac-bypass":
    "Request a hospital review of your records and an itemised care estimate.",
  "cancer-treatment":
    "Share your records to discuss suitable hospital and specialist options.",
  "liver-transplant":
    "Share your records to discuss suitable hospital and specialist options.",
  "kidney-transplant":
    "Request a hospital review of your records and an itemised care estimate.",
  "spine-surgery":
    "Request a hospital review of your records and an itemised care estimate.",
  ivf: "Find hospital options and ask for a personalised treatment quote.",
};

function ProcedureStack({ procedures }: { procedures: Procedure[] }) {
  const [active, setActive] = useState<string | null>(
    procedures[0]?.slug || null,
  );
  const pointerInside = useRef(false);
  const pointerFocus = useRef(false);
  const group = useId();
  const reset = () => setActive(procedures[0]?.slug || null);
  return (
    <div
      className={styles.stack}
      onPointerDownCapture={() => {
        pointerFocus.current = true;
      }}
      onKeyDownCapture={() => {
        pointerFocus.current = false;
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") pointerInside.current = true;
      }}
      onPointerLeave={(event) => {
        pointerInside.current = false;
        if (!event.currentTarget.contains(document.activeElement)) reset();
      }}
      onBlurCapture={(event) => {
        if (
          !event.currentTarget.contains(event.relatedTarget) &&
          !pointerInside.current
        )
          reset();
      }}
    >
      {procedures.map((procedure) => {
        const expanded = active === procedure.slug;
        return (
          <details
            key={procedure.slug}
            className={styles.card}
            name={group}
            open={expanded}
            data-procedure={procedure.slug}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setActive(procedure.slug);
            }}
            onFocusCapture={(event) => {
              if (
                !pointerFocus.current &&
                !event.currentTarget.contains(event.relatedTarget)
              )
                setActive(procedure.slug);
            }}
          >
            <summary
              className={styles.summary}
              onClick={(event) => {
                event.preventDefault();
                setActive(expanded ? null : procedure.slug);
              }}
            >
              <span className={styles.artwork}>
                <ProcedureArtwork slug={procedure.slug} icon={procedure.icon} />
              </span>
              <span className={styles.identity}>
                <span className={styles.category}>
                  <TranslatedText text={procedure.category} />
                </span>
                <h3>
                  <TranslatedText text={procedure.name} />
                </h3>
              </span>
              <Plus className={styles.toggle} size={19} aria-hidden="true" />
            </summary>
            <div className={styles.details}>
              <p className={styles.description}>
                <TranslatedText
                  text={
                    descriptions[procedure.slug] ||
                    "Find hospital options and ask for a personalised treatment quote."
                  }
                />
              </p>
              <div className={styles.footer}>
                <div className={styles.estimate}>
                  {procedure.fromUsd != null ? (
                    <>
                      <span>
                        <TranslatedText text="Estimates from" />
                      </span>
                      <PriceDisplay amountUsd={procedure.fromUsd} size="sm" />
                    </>
                  ) : (
                    <span>
                      <TranslatedText text="Request an estimate" />
                    </span>
                  )}
                </div>
                <Link
                  href={procedure.href}
                  className={styles.link}
                  data-procedure-link
                >
                  <TranslatedText text="Explore options" />
                  <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </details>
        );
      })}
    </div>
  );
}

export function ProcedureDeck({ procedures }: { procedures: Procedure[] }) {
  const split = Math.ceil(procedures.length / 2);
  return (
    <div className={styles.deck}>
      {[procedures.slice(0, split), procedures.slice(split)]
        .filter((group) => group.length)
        .map((group) => (
          <ProcedureStack key={group[0].slug} procedures={group} />
        ))}
    </div>
  );
}
