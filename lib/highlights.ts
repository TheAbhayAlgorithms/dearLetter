export const HIGHLIGHT_COLORS = [
  {
    id: "blue",
    label: "Sky Blue",
    swatch: "#3b7dd8",
    emailColor: "#2b6cb0",
    emailBg: "rgba(59, 125, 216, 0.12)",
  },
  {
    id: "amber",
    label: "Warm Amber",
    swatch: "#c77d1a",
    emailColor: "#b4690e",
    emailBg: "rgba(199, 125, 26, 0.13)",
  },
  {
    id: "crimson",
    label: "Crimson Rose",
    swatch: "#b83a3a",
    emailColor: "#a62b2b",
    emailBg: "rgba(184, 58, 58, 0.12)",
  },
  {
    id: "green",
    label: "Meadow Green",
    swatch: "#478544",
    emailColor: "#387535",
    emailBg: "rgba(71, 133, 68, 0.13)",
  },
  {
    id: "violet",
    label: "Soft Violet",
    swatch: "#8e44ad",
    emailColor: "#7b3599",
    emailBg: "rgba(142, 68, 173, 0.12)",
  },
] as const;

export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]["id"];

export type TextSegment = {
  text: string;
  color?: HighlightColor;
};

const VALID_COLORS = new Set<string>(HIGHLIGHT_COLORS.map((c) => c.id));
const MARKER_RE = /\[\[hl:(blue|amber|crimson|green|violet)\]\]([\s\S]*?)\[\[\/hl\]\]/g;

export function isHighlightColor(value: string): value is HighlightColor {
  return VALID_COLORS.has(value);
}

export function stripHighlightMarkup(body: string): string {
  return body.replace(MARKER_RE, "$2");
}

export function parseHighlightSegments(body: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let lastIndex = 0;

  for (const match of body.matchAll(MARKER_RE)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ text: body.slice(lastIndex, index) });
    }
    const color = match[1];
    const text = match[2];
    if (text) {
      segments.push({
        text,
        color: isHighlightColor(color) ? color : undefined,
      });
    }
    lastIndex = index + match[0].length;
  }

  if (lastIndex < body.length) {
    segments.push({ text: body.slice(lastIndex) });
  }
  return segments;
}
