"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/context/language-context";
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

export function ProcedureDeck({ procedures }: { procedures: Procedure[] }) {
  const [selected, setSelected] = useState(
    Math.floor((procedures.length - 1) / 2),
  );
  const active = Math.max(0, Math.min(selected, procedures.length - 1));
  const id = useId();
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPointer = useRef<{ x: number; y: number } | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(0);
  const selectorRail = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [artworkReady, setArtworkReady] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (typeof IntersectionObserver === "undefined") {
      setArtworkReady(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setArtworkReady(true);
        observer.disconnect();
      },
      { rootMargin: "300px" },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, [procedures.length]);

  function clearHover() {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  }
  useEffect(
    () => () => {
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
    },
    [],
  );
  useEffect(() => {
    const rail = selectorRail.current;
    const button = rail?.querySelector<HTMLButtonElement>(
      '[aria-pressed="true"]',
    );
    if (!rail || !button) return;
    let cancelled = false;
    const reveal = () => {
      if (cancelled) return;
      const frame = rail.getBoundingClientRect();
      const target = button.getBoundingClientRect();
      if (target.left < frame.left + 4)
        rail.scrollLeft += target.left - frame.left - 4;
      else if (target.right > frame.right - 4)
        rail.scrollLeft += target.right - frame.right + 4;
    };
    reveal();
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(reveal);
    observer?.observe(rail);
    observer?.observe(button);
    void document.fonts?.ready.then(reveal);
    window.addEventListener("resize", reveal);
    return () => {
      cancelled = true;
      observer?.disconnect();
      window.removeEventListener("resize", reveal);
    };
  }, [active, procedures.length]);

  if (!procedures.length) return null;
  const choose = (index: number, focus = false) => {
    clearHover();
    const next = (index + procedures.length) % procedures.length;
    setSelected(next);
    if (focus)
      requestAnimationFrame(() =>
        document
          .getElementById(`${id}-choice-${next}`)
          ?.focus({ preventScroll: true }),
      );
  };

  return (
    <div
      className={styles.deck}
      role="group"
      aria-roledescription="carousel"
      aria-label={t("Frequently explored procedures")}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const next =
          event.key === "ArrowRight"
            ? active + 1
            : event.key === "ArrowLeft"
              ? active - 1
              : event.key === "Home"
                ? 0
                : event.key === "End"
                  ? procedures.length - 1
                  : null;
        if (next == null) return;
        event.preventDefault();
        choose(next, true);
      }}
    >
      <div
        ref={stageRef}
        className={styles.stage}
        data-procedure-coverflow
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          const previous = lastPointer.current;
          if (
            previous &&
            Math.hypot(event.clientX - previous.x, event.clientY - previous.y) <
              4
          )
            return;
          lastPointer.current = { x: event.clientX, y: event.clientY };
          const card = (event.target as HTMLElement).closest<HTMLElement>(
            "[data-procedure-index]",
          );
          clearHover();
          if (!card || Number(card.dataset.procedureIndex) === active) return;
          const index = Number(card.dataset.procedureIndex);
          hoverTimer.current = setTimeout(() => {
            setSelected(index);
            hoverTimer.current = null;
          }, 100);
        }}
        onPointerLeave={() => {
          clearHover();
          lastPointer.current = null;
        }}
        onPointerDown={(event) => {
          suppressClick.current = 0;
          clearHover();
          if (event.pointerType === "touch")
            touchStart.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerCancel={() => {
          touchStart.current = null;
        }}
        onPointerUp={(event) => {
          const start = touchStart.current;
          touchStart.current = null;
          if (!start) return;
          const dx = event.clientX - start.x,
            dy = event.clientY - start.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) {
            suppressClick.current = Date.now() + 350;
            choose(active + (dx < 0 ? 1 : -1));
          }
        }}
        onClickCapture={(event) => {
          if (Date.now() < suppressClick.current) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        {procedures.map((procedure, index) => {
          let offset = (index - active + procedures.length) % procedures.length;
          if (offset > procedures.length / 2) offset -= procedures.length;
          const distance = Math.abs(offset),
            current = distance === 0;
          const shift = distance
            ? Math.sign(offset) * (0.58 + (distance - 1) * 0.22)
            : 0;
          const scale = [1, 0.82, 0.66, 0.52][distance] ?? 0.4;
          return (
            <article
              key={procedure.slug}
              className={styles.card}
              data-procedure={procedure.slug}
              data-procedure-index={index}
              data-active={current}
              data-side={offset < 0 ? "left" : "right"}
              data-distance={distance}
              style={
                {
                  "--shift": shift,
                  "--scale": scale,
                  zIndex: procedures.length - distance,
                } as CSSProperties
              }
              aria-label={`${t(procedure.name)} (${index + 1}/${procedures.length})`}
            >
              {!current && (
                <button
                  type="button"
                  className={styles.preview}
                  tabIndex={-1}
                  onClick={() => choose(index)}
                  aria-label={`${t("View")}: ${t(procedure.name)}`}
                >
                  <ProcedureArtwork
                    slug={procedure.slug}
                    icon={procedure.icon}
                    size={96}
                    eager={artworkReady}
                  />
                  {distance === 1 && (
                    <span className={styles.previewTitle}>
                      <TranslatedText text={procedure.name} />
                    </span>
                  )}
                </button>
              )}
              <div
                className={styles.content}
                inert={!current}
                aria-hidden={!current}
              >
                <div className={styles.heading}>
                  <ProcedureArtwork
                    slug={procedure.slug}
                    icon={procedure.icon}
                    size={96}
                    eager={artworkReady}
                  />
                  <div className={styles.identity}>
                    <span className={styles.category}>
                      <TranslatedText text={procedure.category} />
                    </span>
                    <h3>
                      <TranslatedText text={procedure.name} />
                    </h3>
                  </div>
                </div>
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
                    tabIndex={current ? 0 : -1}
                    aria-label={`${t("Explore options")}: ${t(procedure.name)}`}
                  >
                    <TranslatedText text="Explore options" />
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <div className={styles.navigation}>
        <button
          type="button"
          className={styles.arrow}
          onClick={() => choose(active - 1)}
          aria-label={t("Previous")}
        >
          <ChevronLeft size={19} aria-hidden="true" />
        </button>
        <div className={styles.selectors} ref={selectorRail}>
          {procedures.map((procedure, index) => (
            <button
              key={procedure.slug}
              type="button"
              id={`${id}-choice-${index}`}
              className={styles.choice}
              aria-pressed={active === index}
              tabIndex={active === index ? 0 : -1}
              onClick={() => choose(index)}
              onFocus={() => choose(index)}
            >
              <TranslatedText text={procedure.name} />
            </button>
          ))}
        </div>
        <button
          type="button"
          className={styles.arrow}
          onClick={() => choose(active + 1)}
          aria-label={t("Next")}
        >
          <ChevronRight size={19} aria-hidden="true" />
        </button>
      </div>
      <noscript>
        <div className={styles.fallback}>
          {procedures.map((procedure) => (
            <Link key={procedure.slug} href={procedure.href}>
              <TranslatedText text={procedure.name} />
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </noscript>
    </div>
  );
}
