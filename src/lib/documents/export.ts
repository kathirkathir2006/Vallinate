import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import { jsPDF } from "jspdf";

export type ExportSection = {
  heading?: string;
  body: string;
};

export function exportMarkdown(title: string, body: string): string {
  const trimmedTitle = title.trim();
  const trimmedBody = body.trim();
  if (!trimmedBody) {
    return `# ${trimmedTitle}\n`;
  }
  return `# ${trimmedTitle}\n\n${trimmedBody}\n`;
}

export async function exportDocx(
  title: string,
  sections: ExportSection[],
): Promise<Buffer> {
  const children: Paragraph[] = [
    new Paragraph({
      text: title,
      heading: HeadingLevel.TITLE,
    }),
  ];

  for (const section of sections) {
    if (section.heading?.trim()) {
      children.push(
        new Paragraph({
          text: section.heading.trim(),
          heading: HeadingLevel.HEADING_1,
        }),
      );
    }
    const lines = section.body.split(/\r?\n/);
    for (const line of lines) {
      children.push(new Paragraph({ children: [new TextRun(line)] }));
    }
  }

  const doc = new Document({
    sections: [
      {
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

export function exportPdfSimple(title: string, body: string): Uint8Array {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 48;
  const maxWidth = pdf.internal.pageSize.getWidth() - margin * 2;
  let y = margin;

  pdf.setFontSize(18);
  const titleLines = pdf.splitTextToSize(title, maxWidth) as string[];
  pdf.text(titleLines, margin, y);
  y += titleLines.length * 22 + 12;

  pdf.setFontSize(11);
  const bodyLines = pdf.splitTextToSize(body, maxWidth) as string[];
  const lineHeight = 14;
  const pageHeight = pdf.internal.pageSize.getHeight();

  for (const line of bodyLines) {
    if (y > pageHeight - margin) {
      pdf.addPage();
      y = margin;
    }
    pdf.text(line, margin, y);
    y += lineHeight;
  }

  const buf = pdf.output("arraybuffer");
  return new Uint8Array(buf);
}