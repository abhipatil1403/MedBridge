export const MAX_REPORT_BYTES = 20 * 1024 * 1024;
export const REPORT_ACCEPT = ".pdf,.png,.jpg,.jpeg,.txt";
// Canonical values from the deployed case_documents_doc_category_check.
export const REPORT_CATEGORIES = [
  "medical_report",
  "passport",
  "visa_invitation",
  "itemized_quote",
  "discharge_summary",
];
export function reportStorageCategory(category: string) {
  if (REPORT_CATEGORIES.includes(category)) return category;
  if (category === "visa_document") return "visa_invitation";
  return "medical_report";
}
export function validateReport(file: { name: string; size: number }) {
  if (!file.name || !/\.(pdf|png|jpe?g|txt)$/i.test(file.name))
    throw new Error("Choose a PDF, PNG, JPG or TXT report.");
  if (!Number.isInteger(file.size) || file.size <= 0)
    throw new Error("This file is empty. Choose another report.");
  if (file.size > MAX_REPORT_BYTES)
    throw new Error(
      "This report exceeds 20 MB. Choose a smaller file or split it into separate reports.",
    );
}
