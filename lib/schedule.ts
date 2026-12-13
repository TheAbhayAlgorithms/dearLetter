export function deliveryDateAtNine(
  dateOnly: string,
  timezone: string,
): Date {
  const [year, month, day] = dateOnly.split("-").map(Number);
  const local = new Date(Date.UTC(year, month - 1, day, 9, 0, 0));

  // Resolve the actual UTC instant by finding the offset for the requested zone
  // and the local date. This is DST-safe for supported IANA time zones.
  const target = new Date(local);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(target).map((part) => [part.type, part.value]),
  );
  const representedAsUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.minute) ? Number(parts.second) : 0,
  );
  const offset = representedAsUtc - target.getTime();
  return new Date(local.getTime() - offset);
}

export function isValidFutureDate(dateOnly: string, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) return false;
  const [year, month, day] = dateOnly.split("-").map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth) return false;
  const selected = new Date(year, month - 1, day);
  const tomorrow = new Date(now);
  tomorrow.setHours(0, 0, 0, 0);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const latest = new Date(now);
  latest.setFullYear(latest.getFullYear() + 50);
  return selected >= tomorrow && selected <= latest;
}
