"use client";
import { createClient } from "@/lib/supabase/client";
import { validateReport } from "@/lib/upload-policy";
export async function responseJson(response: Response) {
  const text = await response.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      response.status === 413
        ? "The upload is too large. Reports can be up to 20 MB; choose a smaller file or split the report."
        : "The server could not complete this request. Please try again.",
    );
  }
  if (!response.ok)
    throw new Error(data.error || "The request could not be completed.");
  return data;
}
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
  return result;
}
