import pdfParse from 'pdf-parse';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export async function extractTextFromPdf(buffer: Buffer): Promise<{ text: string; pages: number }> {
  const data = await pdfParse(buffer);
  return { text: data.text, pages: data.numpages };
}

export interface HighlightAnnotation {
  page: number;
  text: string;
  color: string; // hex like "#00D4D4"
  category: string;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  return { r, g, b };
}

export async function generateHighlightedPdf(
  originalPdfBuffer: Buffer,
  annotations: HighlightAnnotation[]
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.load(originalPdfBuffer);
  const pages = pdfDoc.getPages();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Group annotations by page
  const byPage = new Map<number, HighlightAnnotation[]>();
  for (const ann of annotations) {
    const list = byPage.get(ann.page) || [];
    list.push(ann);
    byPage.set(ann.page, list);
  }

  // Add a legend page at the end
  const legendPage = pdfDoc.addPage([595, 842]);
  const { r: lr, g: lg, b: lb } = hexToRgb('#000000');
  legendPage.drawRectangle({
    x: 0, y: 0, width: 595, height: 842,
    color: rgb(lr, lg, lb),
  });

  legendPage.drawText('ScriptKai — Breakdown Legend', {
    x: 50, y: 800,
    size: 16, font,
    color: rgb(0, 0.83, 0.83),
  });

  const categories = [
    { name: 'Characters', color: '#FF6B6B' },
    { name: 'Props', color: '#FFD93D' },
    { name: 'Set Decoration', color: '#6BCB77' },
    { name: 'Special Effects', color: '#FF9F43' },
    { name: 'Makeup', color: '#C77DFF' },
    { name: 'Costumes', color: '#4ECDC4' },
  ];

  categories.forEach((cat, i) => {
    const { r, g, b } = hexToRgb(cat.color);
    legendPage.drawRectangle({
      x: 50, y: 760 - i * 30,
      width: 20, height: 20,
      color: rgb(r, g, b),
    });
    legendPage.drawText(cat.name, {
      x: 80, y: 764 - i * 30,
      size: 12, font,
      color: rgb(1, 1, 1),
    });
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
