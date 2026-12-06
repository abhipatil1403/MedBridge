"use client";
import { createClient } from "./supabase/client";
import { validateReport } from "./upload-policy";
import { responseJson } from "./http-response";
export async function vaultAction(body: unknown) {
  return responseJson(
    await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}
export async function savePersonalReport(
  file: File,
  metadata: {
    label?: string;
    group?: string;
    tags?: string[];
    description?: string;
  } = {},
) {
  validateReport(file);
  const ticket = await vaultAction({
    action: "prepare",
    name: file.name,
    size: file.size,
  });
  const type = /\.pdf$/i.test(file.name)
    ? "application/pdf"
    : /\.png$/i.test(file.name)
      ? "image/png"
      : /\.jpe?g$/i.test(file.name)
        ? "image/jpeg"
        : "text/plain";
  const uploaded = await createClient()
    .storage.from("case-documents")
    .uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: type });
  if (uploaded.error)
    throw Error("The file upload failed. Please choose it again.");
  return vaultAction({
    action: "finalize",
    receipt: ticket.receipt,
    ...metadata,
  });
}
export async function attachVaultReports(ids: string[], caseId: string) {
  for (const id of ids) await vaultAction({ action: "share", id, caseId });
}
