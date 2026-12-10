"use client";
import { parseOpinionBrief } from "@/lib/second-opinion";
import { useLanguage } from "@/context/language-context";
import { Download } from "@/components/ui-icons";
export function OpinionBriefView({
  question,
  summary,
}: {
  question: string;
  summary?: string;
}) {
  const { t } = useLanguage();
  const brief = parseOpinionBrief(question);
  if (!brief) return null;
  return (
    <section className="opinion-saved-brief">
      <div className="opinion-comparison">
        <div>
          <h3>{t("Your starting point")}</h3>
          <p>{brief.currentPlan}</p>
          <h3>{t("What matters to you")}</h3>
          <p>
            {brief.priorities.join(" · ") || t("Discuss with your specialist")}
          </p>
        </div>
        <div>
          <h3>{t("Specialist's written review")}</h3>
          <p>
            {summary ||
              t(
                "The written review will appear here when the specialist completes it.",
              )}
          </p>
        </div>
      </div>
      <h3>{t("Questions to take forward")}</h3>
      <p>{brief.questions}</p>
      <p className="ai-small">
        {t(
          "Compare these perspectives with your treating doctor. This view does not decide which diagnosis or treatment is correct.",
        )}
      </p>
      <button
        type="button"
        className="ai-text-button"
        onClick={() => {
          const blob = new Blob(
            [
              question +
                "\n\nSpecialist's written review:\n" +
                (summary || "Not available yet"),
            ],
            { type: "text/plain;charset=utf-8" },
          );
          const url = URL.createObjectURL(blob),
            anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = "medbridge-second-opinion-brief.txt";
          anchor.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }}
      >
        <Download size={14} />
        {t("Download decision brief")}
      </button>
    </section>
  );
}
