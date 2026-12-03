/**
 * Safe PDF Text Extractor
 * Handles both pdf-parse v1 (function) and v2+ (PDFParse class)
 */
export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  try {
    const pdfModule = await import('pdf-parse');
    const pdfExport = (pdfModule as any).default || pdfModule;

    // Check if it's a class with constructor (v2+)
    if (pdfExport.PDFParse && typeof pdfExport.PDFParse === 'function') {
      const parser = new pdfExport.PDFParse({ data: buffer });
      if (typeof parser.load === 'function') {
        await parser.load();
      }
      if (typeof parser.getText === 'function') {
        const textResult = await parser.getText();
        if (typeof textResult === 'string') return textResult;
        if (textResult?.text) return textResult.text;
      }
    }

    // Check if the default export itself is a callable function (v1.x)
    if (typeof pdfExport === 'function') {
      const data = await pdfExport(buffer);
      return data.text || '';
    }

    return '';
  } catch (err) {
    console.warn('PDF text extraction error, falling back to raw scan:', err);
    // Fallback: extract ASCII string fragments from buffer
    const raw = buffer.toString('utf-8');
    const printable = raw.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ');
    return printable.slice(0, 8000);
  }
}
