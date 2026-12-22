"use client";
import {FeedbackMessage} from "@/components/feedback";
import { useState } from "react";
import { useLanguage } from "@/context/language-context";
import { EditorialDialog } from "./editorial-dialog";
export function AssistantFeedback({ messageId }: { messageId: string }) {
  const { t } = useLanguage(),
    [open, setOpen] = useState(false),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="mt-4 text-xs">
      <button
        className="text-[#52677b] underline"
        onClick={() => setOpen(true)}
      >
        {t("Give feedback on this answer")}
      </button>
      <FeedbackMessage>{message}</FeedbackMessage>
      <EditorialDialog
        open={open}
        title={t("Answer feedback")}
        onClose={() => setOpen(false)}
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const f = new FormData(e.currentTarget);
              const r = await fetch("/api/ai/feedback", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  messageId,
                  rating: f.get("rating"),
                  comment: f.get("comment"),
                }),
              });
              const b = await r.json();
              if (!r.ok) throw Error(b.error);
              setMessage("Feedback saved for review.");
              setOpen(false);
            } catch (e) {
              setMessage((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block">
            {t("How was this answer?")}
            <select name="rating" className="editorial-field mt-2">
              <option value="helpful">{t("Helpful")}</option>
              <option value="incorrect">{t("Incorrect information")}</option>
              <option value="unsafe">{t("Safety concern")}</option>
              <option value="unhelpful">
                {t("Did not answer my question")}
              </option>
            </select>
          </label>
          <label className="block">
            {t("What should we review?")}
            <textarea
              name="comment"
              className="editorial-field mt-2"
              maxLength={2000}
            />
          </label>
          <button className="editorial-button" disabled={busy}>
            {t("Send feedback")}
          </button>
        </form>
      </EditorialDialog>
    </div>
  );
}
