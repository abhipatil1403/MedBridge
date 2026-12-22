"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { FeedbackMessage } from "@/components/feedback";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ReportPicker } from "./report-picker";
import { attachVaultReports } from "@/lib/personal-vault-client";
export function CaseReportReuse({
  caseId,
  condition,
}: {
  caseId: string;
  condition: string;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const router = useRouter(),
    [ids, setIds] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  return (
    <div className="my-5 space-y-3">
      <ReportPicker condition={condition} selected={ids} onSelect={setIds} />
      {ids.length > 0 && (
        <button
          className="editorial-button-outline"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await attachVaultReports(ids, caseId);
              setMessage("Selected vault reports are attached to this case.");
              setIds([]);
              router.refresh();
            } catch (e) {
              setMessage((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? uiLabel("Attaching…") : uiLabel("Attach selected vault reports to this case")}
        </button>
      )}
      {message && (
        <FeedbackMessage role="status" className="text-sm text-slate-600">
          {message}
        </FeedbackMessage>
      )}
    </div>
  );
}
