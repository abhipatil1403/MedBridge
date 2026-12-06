"use client";
import { createClient } from "@/lib/supabase/client";
import { validateReport } from "@/lib/upload-policy";
import { responseJson } from "@/lib/http-response";
import {
  attachVaultReports,
  savePersonalReport,
} from "./personal-vault-client";
export { responseJson };

export async function uploadReport(
  file: File,
  caseId: string,
  category = "other",
  analyzeWithAi = false,
) {
  validateReport(file);
  const ticket = await responseJson(
    await fetch("/api/vault/upload-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        caseId,
        name: file.name,
        size: file.size,
        category,
      }),
    }),
  );
  const { error } = await createClient()
    .storage.from("case-vault")
    .uploadToSignedUrl(ticket.path, ticket.token, file, {
      contentType: file.type || "application/octet-stream",
    });
  if (error)
    throw new Error(
      "Report upload failed: " +
        error.message +
        ". Your case is saved; retry in Documents.",
    );
  return responseJson(
    await fetch("/api/vault/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receipt: ticket.receipt, analyzeWithAi }),
    }),
  );
}
export async function submitInquiry(form: FormData) {
  const file = form.get("file");
  if (file instanceof File && file.size) validateReport(file);
  const values = Object.fromEntries(
    [...form.entries()].filter(([key]) => key !== "file"),
  );
  const result = await responseJson(
    await fetch("/api/quotes/free-quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    }),
  );
  if (!result.caseId)
    throw new Error("The case could not be created. Please try again.");
  if (file instanceof File && file.size) {
    try {
      await uploadReport(file, result.caseId);
    } catch (e) {
      result.documentWarning =
        "Case created. " +
        (e instanceof Error
          ? e.message
          : "Report upload failed. Retry in your case’s Documents tab.");
    }
  }
  try {
    const saved = JSON.parse(String(form.get("vaultIds") || "[]"));
    if (Array.isArray(saved) && saved.length)
      await attachVaultReports(saved, result.caseId);
    if (file instanceof File && file.size && form.get("saveToVault") === "yes")
      await savePersonalReport(file, {
        group: "Quote request reports",
        description: "Saved with a treatment enquiry",
      });
  } catch (e) {
    result.documentWarning =
      "Case created. " +
      (e instanceof Error
        ? e.message
        : "Saved reports could not be attached. Retry from your case workspace.");
  }
  return result;
}
