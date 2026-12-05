/** OCR runs in the user's browser; the report image is not sent to an OCR service. */
export async function readReportImage(file: File) {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr",
    langPath: "https://tessdata.projectnaptha.com/4.0.0_fast",
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      worker.recognize(file).then((r) => r.data.text.slice(0, 12000)),
      new Promise<string>((_, reject) => {
        timer = setTimeout(
          () => reject(Error("Text extraction timed out.")),
          25000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
    await worker.terminate();
  }
}
