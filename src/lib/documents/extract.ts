import mammoth from "mammoth";
import * as XLSX from "xlsx";

export const MAX_EXTRACT_BYTES = 15 * 1024 * 1024;

export type ExtractedFileMeta = {
  filename: string;
  mime: string | null;
  byteSize: number;
  format: string;
  sheets?: string[];
  note?: string;
};

export type ExtractTextResult = {
  text: string;
  meta: ExtractedFileMeta;
};

function assertMaxSize(buffer: Buffer, filename: string): void {
  if (buffer.byteLength > MAX_EXTRACT_BYTES) {
    throw new Error(
      `File "${filename}" exceeds the ${MAX_EXTRACT_BYTES} byte extraction limit.`,
    );
  }
}

function baseMeta(
  buffer: Buffer,
  filename: string,
  mime: string | null,
  format: string,
  extra?: Partial<ExtractedFileMeta>,
): ExtractedFileMeta {
  return {
    filename,
    mime,
    byteSize: buffer.byteLength,
    format,
    ...extra,
  };
}

function extensionOf(filename: string): string {
  const idx = filename.lastIndexOf(".");
  if (idx === -1) return "";
  return filename.slice(idx + 1).toLowerCase();
}

async function extractPdf(
  buffer: Buffer,
  filename: string,
  mime: string | null,
): Promise<ExtractTextResult> {
  let note =
    "PDF text extraction requires a configured parser; stored filename only until pdf-parse or another parser is available.";

  try {
    const mod = (await import(
      /* webpackIgnore: true */ "pdf-parse" as string
    )) as { default?: (buf: Buffer) => Promise<{ text?: string }> };
    const pdfParse = mod.default ?? mod;
    if (typeof pdfParse === "function") {
      const parsed = await pdfParse(buffer);
      const text = typeof parsed.text === "string" ? parsed.text.trim() : "";
      if (text) {
        return {
          text,
          meta: baseMeta(buffer, filename, mime, "pdf", {
            note: "Extracted via pdf-parse.",
          }),
        };
      }
      note = "pdf-parse returned no text; filename retained in metadata.";
    }
  } catch {
    // Optional dependency not installed.
  }

  return {
    text: `[PDF uploaded: ${filename}] ${note}`,
    meta: baseMeta(buffer, filename, mime, "pdf", { note }),
  };
}

function sheetToText(workbook: XLSX.WorkBook, sheetName: string): string {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return "";
  return XLSX.utils.sheet_to_csv(sheet).trim();
}

export async function extractTextFromFile(
  buffer: Buffer,
  filename: string,
  mime: string | null,
): Promise<ExtractTextResult> {
  assertMaxSize(buffer, filename);

  const ext = extensionOf(filename);
  const mimeLower = mime?.toLowerCase() ?? "";

  if (
    ext === "txt" ||
    mimeLower === "text/plain" ||
    ext === "md" ||
    mimeLower === "text/markdown"
  ) {
    return {
      text: buffer.toString("utf8"),
      meta: baseMeta(buffer, filename, mime, ext || "text"),
    };
  }

  if (ext === "csv" || mimeLower === "text/csv") {
    return {
      text: buffer.toString("utf8"),
      meta: baseMeta(buffer, filename, mime, "csv"),
    };
  }

  if (
    ext === "docx" ||
    mimeLower ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return {
      text: result.value.trim(),
      meta: baseMeta(buffer, filename, mime, "docx"),
    };
  }

  if (
    ext === "xlsx" ||
    mimeLower ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  ) {
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheets = workbook.SheetNames;
    const parts = sheets.map(
      (name) => `## Sheet: ${name}\n${sheetToText(workbook, name)}`,
    );
    return {
      text: parts.join("\n\n").trim(),
      meta: baseMeta(buffer, filename, mime, "xlsx", { sheets }),
    };
  }

  if (ext === "pdf" || mimeLower === "application/pdf") {
    return extractPdf(buffer, filename, mime);
  }

  throw new Error(
    `Unsupported file type for extraction: ${filename} (${mime ?? "unknown mime"})`,
  );
}