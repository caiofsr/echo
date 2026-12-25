import fontkit from "@pdf-lib/fontkit";
import boldFont from "dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?inline";
import regularFont from "dejavu-fonts-ttf/ttf/DejaVuSans.ttf?inline";
import type { PDFDocument, PDFFont } from "pdf-lib";

/**
 * Embeds DejaVu, since the PDF standard fonts only cover Latin-1 and throw on
 * any other character a client, project or task name may carry.
 */
export async function embedFonts(pdf: PDFDocument) {
  pdf.registerFontkit(fontkit);
  const [regular, bold] = await Promise.all(
    [regularFont, boldFont].map((font) =>
      pdf.embedFont(font, { subset: true }),
    ),
  );
  return { regular, bold };
}

/** Breaks text by paragraph and word; a word wider than the line is split. */
export function wrapText(
  text: string,
  font: PDFFont,
  size: number,
  width: number,
) {
  return text.split(/\r\n?|\n/).flatMap((paragraph) => {
    const lines: string[] = [];
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const character of word) {
        if (font.widthOfTextAtSize(line + character, size) > width && line) {
          lines.push(line);
          line = "";
        }
        line += character;
      }
    }
    return [...lines, line];
  });
}
