import { HIGHLIGHT_COLORS, isHighlightColor } from "./highlights";

export function retryDelayMinutes(attempt: number) {
  const delays = [30, 120, 360, 1440, 4320];
  return delays[Math.min(Math.max(attempt - 1, 0), delays.length - 1)];
}

export function shouldMarkLate(sendAt: Date, now = new Date()) {
  return sendAt.getTime() < now.getTime();
}

export function overdueNote(sendAt: Date, now = new Date()) {
  return shouldMarkLate(sendAt, now)
    ? "\n\nThis letter arrived later than planned. We’re sorry for the delay."
    : "";
}

export function escapeEmailHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const COLOR_MAP = Object.fromEntries(
  HIGHLIGHT_COLORS.map((c) => [c.id, { color: c.emailColor, bg: c.emailBg }]),
);

export function renderLetterHtml(value: string) {
  const escaped = escapeEmailHtml(value);
  const withHighlights = escaped.replace(
    /\[\[hl:(blue|amber|crimson|green|violet)\]\]([\s\S]*?)\[\[\/hl\]\]/g,
    (_match, color: string, content: string) => {
      if (!isHighlightColor(color)) return content;
      const palette = COLOR_MAP[color];
      return `<span style="color:${palette.color};background-color:${palette.bg};padding:0 3px;border-radius:3px;">${content}</span>`;
    },
  );
  return withHighlights.replace(/\n/g, "<br>");
}

export function isSendRecoveryDue(status: string, nextAttemptAt: Date | null, now = new Date()) {
  if (status !== "sending") return false;
  return !nextAttemptAt || nextAttemptAt.getTime() <= now.getTime();
}

export function advanceTestDate(dateOnly: string, years: number) {
  const [year, month, day] = dateOnly.split("-").map(Number);
  const targetYear = year + years;
  const targetMonthEnd = new Date(Date.UTC(targetYear, month, 0)).getUTCDate();
  const targetDay = Math.min(day, targetMonthEnd);
  return `${targetYear}-${String(month).padStart(2, "0")}-${String(targetDay).padStart(2, "0")}`;
}
