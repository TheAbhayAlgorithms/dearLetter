import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, PDFFont, PDFPage, rgb } from "pdf-lib";
import { HIGHLIGHT_COLORS, HighlightColor, parseHighlightSegments } from "./highlights";

const PAGE_WIDTH = 595.28; // A4
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 64;
const TOP_Y = PAGE_HEIGHT - 64;
const BOTTOM_Y = 96;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

const PAPER_BG = hexToRgb("#f8f4ec");
const PAPER_BORDER = hexToRgb("#e2dad0");
const INK_COLOR = hexToRgb("#1a1714");
const MUTED_COLOR = hexToRgb("#5f584d");
const WAX_OUTER = hexToRgb("#9c2623");
const WAX_INNER = hexToRgb("#851b19");
const WAX_RING = hexToRgb("#5c1110");
const WAX_TEXT = hexToRgb("#f5dad3");

const COLOR_LOOKUP: Record<HighlightColor, ReturnType<typeof rgb>> = Object.fromEntries(
  HIGHLIGHT_COLORS.map((c) => [c.id, hexToRgb(c.emailColor)]),
) as Record<HighlightColor, ReturnType<typeof rgb>>;

let cachedFontBytes: Promise<Uint8Array> | null = null;

function loadInstrumentSerif(): Promise<Uint8Array> {
  if (!cachedFontBytes) {
    const fontPath = path.join(process.cwd(), "lib/fonts/InstrumentSerif-Regular.ttf");
    cachedFontBytes = readFile(fontPath).then((buf) => new Uint8Array(buf));
  }
  return cachedFontBytes;
}

function safeMeasure(font: PDFFont, text: string, size: number): number {
  try {
    return font.widthOfTextAtSize(text, size);
  } catch {
    // Strip characters unsupported by the embedded TTF (e.g. emojis)
    return 0;
  }
}

function sanitizeForFont(font: PDFFont, text: string, size: number): string {
  try {
    font.widthOfTextAtSize(text, size);
    return text;
  } catch {
    let out = "";
    for (const ch of text) {
      try {
        font.widthOfTextAtSize(ch, size);
        out += ch;
      } catch {
        // skip unsupported glyph
      }
    }
    return out;
  }
}

function createParchmentPage(doc: PDFDocument): PDFPage {
  const page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  page.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT,
    color: PAPER_BG,
  });
  page.drawRectangle({
    x: 24,
    y: 24,
    width: PAGE_WIDTH - 48,
    height: PAGE_HEIGHT - 48,
    borderColor: PAPER_BORDER,
    borderWidth: 1,
  });
  return page;
}

function drawWaxSeal(page: PDFPage, font: PDFFont) {
  const cx = PAGE_WIDTH - 68;
  const cy = 62;

  page.drawCircle({ x: cx, y: cy, size: 24, color: WAX_OUTER });
  page.drawCircle({
    x: cx,
    y: cy,
    size: 17,
    color: WAX_INNER,
    borderColor: WAX_RING,
    borderWidth: 1.5,
  });

  const label = "DL";
  const labelSize = 13;
  const w = safeMeasure(font, label, labelSize);
  page.drawText(label, {
    x: cx - w / 2,
    y: cy - labelSize / 3,
    size: labelSize,
    font,
    color: WAX_TEXT,
  });
}

type StyledToken = { text: string; color: ReturnType<typeof rgb> };

function wrapLines(
  body: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): StyledToken[][] {
  const segments = parseHighlightSegments(body);
  // Split into paragraphs by newline while preserving color
  const paragraphs: StyledToken[][] = [[]];

  for (const seg of segments) {
    const color = seg.color ? COLOR_LOOKUP[seg.color] : INK_COLOR;
    const parts = seg.text.split("\n");
    parts.forEach((part, idx) => {
      if (idx > 0) paragraphs.push([]);
      const clean = sanitizeForFont(font, part, fontSize);
      if (!clean) return;
      // Tokenize keeping spaces attached to words
      const tokens = clean.match(/\S+\s*|\s+/g) ?? [clean];
      for (const token of tokens) {
        paragraphs[paragraphs.length - 1].push({ text: token, color });
      }
    });
  }

  const lines: StyledToken[][] = [];
  for (const para of paragraphs) {
    if (para.length === 0) {
      lines.push([]);
      continue;
    }
    let currentLine: StyledToken[] = [];
    let currentWidth = 0;

    for (const token of para) {
      const tokenWidth = safeMeasure(font, token.text, fontSize);
      if (currentWidth + tokenWidth > maxWidth && currentLine.length > 0) {
        lines.push(currentLine);
        currentLine = [{ text: token.text.replace(/^\s+/, ""), color: token.color }];
        currentWidth = safeMeasure(font, currentLine[0].text, fontSize);
      } else {
        currentLine.push(token);
        currentWidth += tokenWidth;
      }
    }
    if (currentLine.length > 0) lines.push(currentLine);
  }

  return lines;
}

export async function generateLetterPdf(input: {
  title?: string | null;
  body: string;
  writtenLabel: string;
}): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const fontBytes = await loadInstrumentSerif();
  const font = await doc.embedFont(fontBytes);

  let page = createParchmentPage(doc);
  let y = TOP_Y;

  // Header: "Dear Later" + written date
  page.drawText("Dear Later", {
    x: MARGIN_X,
    y,
    size: 28,
    font,
    color: INK_COLOR,
  });

  const dateText = sanitizeForFont(font, input.writtenLabel, 12);
  const dateWidth = safeMeasure(font, dateText, 12);
  page.drawText(dateText, {
    x: PAGE_WIDTH - MARGIN_X - dateWidth,
    y: y + 4,
    size: 12,
    font,
    color: MUTED_COLOR,
  });

  y -= 16;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_WIDTH - MARGIN_X, y },
    thickness: 0.75,
    color: PAPER_BORDER,
  });
  y -= 34;

  // Optional title
  if (input.title?.trim()) {
    const titleSize = 34;
    const titleLines = wrapLines(input.title.trim(), font, titleSize, CONTENT_WIDTH);
    for (const line of titleLines) {
      let x = MARGIN_X;
      for (const tok of line) {
        page.drawText(tok.text, { x, y, size: titleSize, font, color: INK_COLOR });
        x += safeMeasure(font, tok.text, titleSize);
      }
      y -= 40;
    }
    y -= 10;
  }

  // Body
  const bodySize = 15;
  const lineHeight = 24;
  const bodyLines = wrapLines(input.body, font, bodySize, CONTENT_WIDTH);

  for (const line of bodyLines) {
    if (y < BOTTOM_Y) {
      page = createParchmentPage(doc);
      y = TOP_Y;
    }
    let x = MARGIN_X;
    for (const tok of line) {
      if (tok.text) {
        page.drawText(tok.text, {
          x,
          y,
          size: bodySize,
          font,
          color: tok.color,
        });
        x += safeMeasure(font, tok.text, bodySize);
      }
    }
    y -= lineHeight;
  }

  // DL wax seal on the bottom-right of the last page
  drawWaxSeal(page, font);

  const bytes = await doc.save();
  return Buffer.from(bytes);
}
