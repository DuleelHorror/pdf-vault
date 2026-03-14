import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export interface TextRect {
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
}

export interface TextMatch {
  page: number;
  text: string;
  rects: TextRect[];
}

// Offscreen canvas for measuring text widths with the real font
const measureCanvas = document.createElement('canvas');
const measureCtx = measureCanvas.getContext('2d')!;

function measureSubstring(
  fullStr: string,
  startChar: number,
  endChar: number,
  fontFamily: string,
  fontSize: number,
  fullWidth: number
): { offsetX: number; width: number } {
  // Set font on the measuring context
  measureCtx.font = `${fontSize}px ${fontFamily}`;

  const measuredFull = measureCtx.measureText(fullStr).width;

  // If the canvas can't measure (width 0), fall back to proportional
  if (measuredFull <= 0) {
    const charWidth = fullWidth / (fullStr.length || 1);
    return {
      offsetX: startChar * charWidth,
      width: (endChar - startChar + 1) * charWidth,
    };
  }

  // Scale factor: PDF reported width vs canvas measured width
  const scale = fullWidth / measuredFull;

  const prefixWidth = measureCtx.measureText(fullStr.slice(0, startChar)).width;
  const subWidth = measureCtx.measureText(fullStr.slice(startChar, endChar + 1)).width;

  return {
    offsetX: prefixWidth * scale,
    width: subWidth * scale,
  };
}

export async function findTextPositions(
  pdfBytes: ArrayBuffer,
  searchText: string,
  pageNumber?: number
): Promise<TextMatch[]> {
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(pdfBytes.slice(0)) }).promise;
  const matches: TextMatch[] = [];
  const searchLower = searchText.toLowerCase();

  const startPage = pageNumber || 1;
  const endPage = pageNumber || pdf.numPages;

  for (let p = startPage; p <= endPage; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = content.items.filter(
      (item: any) => typeof item.str === 'string'
    ) as any[];

    if (items.length === 0) continue;

    // Build concatenated text and track which item each char belongs to
    const charMap: { itemIdx: number; charIdx: number }[] = [];
    let fullText = '';

    for (let i = 0; i < items.length; i++) {
      const str = items[i].str as string;
      for (let c = 0; c < str.length; c++) {
        charMap.push({ itemIdx: i, charIdx: c });
      }
      fullText += str;

      // Add space between items if they don't already end/start with one
      if (i < items.length - 1 && str.length > 0 && !str.endsWith(' ')) {
        const nextStr = items[i + 1].str as string;
        if (nextStr.length > 0 && !nextStr.startsWith(' ')) {
          charMap.push({ itemIdx: i, charIdx: str.length }); // virtual space
          fullText += ' ';
        }
      }
    }

    const fullTextLower = fullText.toLowerCase();
    let searchFrom = 0;

    while (true) {
      const idx = fullTextLower.indexOf(searchLower, searchFrom);
      if (idx === -1) break;

      const matchEnd = idx + searchText.length;
      // Collect the items that this match spans
      const involvedItems = new Set<number>();
      for (let ci = idx; ci < matchEnd && ci < charMap.length; ci++) {
        involvedItems.add(charMap[ci].itemIdx);
      }

      const rects: TextRect[] = [];
      for (const itemIdx of involvedItems) {
        const item = items[itemIdx];
        const transform = item.transform as number[];
        const fontSize = Math.abs(transform[0]) || Math.abs(transform[3]) || 12;
        const itemStr = item.str as string;
        const itemWidth = item.width as number;
        const fontFamily = (item.fontName as string) || 'sans-serif';

        // Find which chars of THIS item are part of the match
        let firstCharInItem = 0;
        let lastCharInItem = itemStr.length - 1;
        for (let ci = idx; ci < matchEnd && ci < charMap.length; ci++) {
          if (charMap[ci].itemIdx === itemIdx) {
            firstCharInItem = charMap[ci].charIdx;
            break;
          }
        }
        for (let ci = matchEnd - 1; ci >= idx; ci--) {
          if (ci < charMap.length && charMap[ci].itemIdx === itemIdx) {
            lastCharInItem = charMap[ci].charIdx;
            break;
          }
        }

        // Clamp to actual string bounds
        if (lastCharInItem >= itemStr.length) lastCharInItem = itemStr.length - 1;

        const { offsetX, width: subWidth } = measureSubstring(
          itemStr, firstCharInItem, lastCharInItem, fontFamily, fontSize, itemWidth
        );

        rects.push({
          x: transform[4] + offsetX,
          y: transform[5],
          width: subWidth,
          height: (item.height as number) || fontSize,
          fontSize,
        });
      }

      matches.push({
        page: p,
        text: fullText.slice(idx, matchEnd),
        rects,
      });

      searchFrom = idx + 1;
    }
  }

  pdf.destroy();
  return matches;
}

export async function replaceTextInPdf(
  pdfBytes: ArrayBuffer,
  matches: TextMatch[],
  replacementText: string
): Promise<ArrayBuffer> {
  const pdfDoc = await PDFDocument.load(pdfBytes.slice(0));
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();

  for (const match of matches) {
    const pageIdx = match.page - 1;
    if (pageIdx < 0 || pageIdx >= pages.length) continue;
    const page = pages[pageIdx];

    // Calculate total original width
    let totalWidth = 0;
    for (const rect of match.rects) {
      totalWidth += rect.width;
    }

    const padding = 1;

    // Draw white rectangles over original text
    for (const rect of match.rects) {
      page.drawRectangle({
        x: rect.x - padding,
        y: rect.y - padding,
        width: rect.width + padding * 2,
        height: rect.height + padding * 2,
        color: rgb(1, 1, 1),
      });
    }

    // Draw replacement text at the position of the first rect
    if (match.rects.length > 0) {
      const firstRect = match.rects[0];
      let fontSize = firstRect.fontSize;

      // Shrink font if replacement is wider than available space
      const maxWidth = totalWidth > 0 ? totalWidth : firstRect.width;
      let textWidth = font.widthOfTextAtSize(replacementText, fontSize);
      if (textWidth > maxWidth && maxWidth > 0) {
        fontSize = fontSize * (maxWidth / textWidth);
        textWidth = font.widthOfTextAtSize(replacementText, fontSize);
      }

      // Center vertically: baseline offset so text sits centered in the rect
      const ascent = font.heightAtSize(fontSize, { descender: false });
      const descent = font.heightAtSize(fontSize) - ascent;
      const baselineY = firstRect.y + (firstRect.height - ascent - descent) / 2;

      page.drawText(replacementText, {
        x: firstRect.x,
        y: baselineY,
        size: fontSize,
        font,
        color: rgb(0, 0, 0),
      });
    }
  }

  const modifiedBytes = await pdfDoc.save();
  return modifiedBytes.buffer as ArrayBuffer;
}
