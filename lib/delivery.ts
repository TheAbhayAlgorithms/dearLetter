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
