"use client";
import {UiCopy} from "@/components/ui-copy";
import { useId } from "react";
import { parseAssessmentScores } from "@/lib/operations-metrics";
import { csvCell } from "@/lib/journey-planning";

type Entry = { id: string; due: string | null; label: string; note: string };

export function RehabChart({
  title,
  entries,
}: {
  title: string;
  entries: Entry[];
}) {
  const titleId = useId();
  const points = entries
    .map((e) => ({
      due: e.due || "",
      note: e.note || "",
      scores: parseAssessmentScores(e.label),
    }))
    .filter((p): p is { due: string; note: string; scores: [number, number] } =>
      Boolean(p.scores && p.due),
    )
    .sort((a, b) => a.due.localeCompare(b.due));

  if (!points.length) return null;

  const w = 520;
  const h = 150;
  const padX = 28;
  const padY = 18;
  const xFor = (i: number) =>
    points.length === 1
      ? w / 2
      : padX + (i / (points.length - 1)) * (w - padX * 2);
  const yFor = (val: number) => padY + ((10 - val) / 10) * (h - padY * 2);

  const painPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xFor(i).toFixed(1)},${yFor(p.scores[0]).toFixed(1)}`)
    .join(" ");
  const mobilityPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xFor(i).toFixed(1)},${yFor(p.scores[1]).toFixed(1)}`)
    .join(" ");

  function downloadCsv() {
    const rows = [
      ["Date (UTC)", "Pain (0-10)", "Mobility (0-10)", "Notes"],
      ...points.map((p) => [p.due, p.scores[0], p.scores[1], p.note]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "rehabilitation-assessments.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-[#FAFAF9] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#0B1F3A]" />
            <UiCopy value="Pain (lower is better)"/>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#0B5C4C]" />
            <UiCopy value="Mobility (higher is better)"/>
          </span>
        </div>
        <button
          type="button"
          onClick={downloadCsv}
          className="editorial-button-outline px-3 py-1 text-xs print:hidden"
        >
          <UiCopy value="Export CSV"/>
        </button>
      </div>
      {points.length >= 2 && (
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full max-w-[560px]"
          role="img"
          aria-labelledby={titleId}
        >
          <title id={titleId}>
            Self-reported pain and mobility trend for {title}
          </title>
          <desc>
            {points.length} entries from {points[0].due} to{" "}
            {points[points.length - 1].due}.
          </desc>
          {[0, 5, 10].map((tick) => (
            <g key={tick}>
              <line
                x1={padX}
                x2={w - padX}
                y1={yFor(tick)}
                y2={yFor(tick)}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text
                x={4}
                y={yFor(tick) + 4}
                fontSize="10"
                fill="#64748b"
              >
                {tick}
              </text>
            </g>
          ))}
          <path d={painPath} fill="none" stroke="#0B1F3A" strokeWidth="2" />
          <path d={mobilityPath} fill="none" stroke="#0B5C4C" strokeWidth="2" />
          {points.map((p, i) => (
            <g key={`${p.due}-${i}`}>
              <circle cx={xFor(i)} cy={yFor(p.scores[0])} r="3" fill="#0B1F3A" />
              <circle cx={xFor(i)} cy={yFor(p.scores[1])} r="3" fill="#0B5C4C" />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
