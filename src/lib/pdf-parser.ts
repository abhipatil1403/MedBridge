/** Real text extraction only; unreadable or scanned PDFs remain available for human review. */
export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  let parser: any;
  try {
    // Configure the packaged worker before loading PDFParse. Data URLs work on Windows and Vercel.
    const { getData } = await import("pdf-parse/worker");
    const { PDFParse } = await import("pdf-parse");
    PDFParse.setWorker(getData());
    parser = new PDFParse({ data: Uint8Array.from(buffer) });
    const result = await parser.getText();
    return typeof result?.text === "string" ? result.text : "";
  } catch {
    return "";
  } finally {
    if (parser) await parser.destroy().catch(() => {});
  }
}
