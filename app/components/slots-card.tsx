export function SlotsCard({
  used = 0,
  maxSlots = 5,
}: {
  used?: number;
  maxSlots?: number;
}) {
  const clampedUsed = Math.min(Math.max(used, 0), maxSlots);
  const free = Math.max(maxSlots - clampedUsed, 0);
  const exhausted = free === 0;

  return (
    <div className="rounded-lg border border-hairline bg-ink/[0.03] px-4 py-3.5">
      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-muted">
        <span>Slots</span>
        <span>
          {free} / {maxSlots} free
        </span>
      </div>
      <div className="mt-2.5 flex gap-2" aria-hidden="true">
        {Array.from({ length: maxSlots }).map((_, index) => (
          <span
            key={index}
            className={`h-[3px] flex-1 rounded-full transition-colors ${
              index < clampedUsed ? "bg-wax" : "bg-muted/35"
            }`}
          />
        ))}
      </div>
      <p className={`mt-2.5 text-xs ${exhausted ? "font-medium text-wax" : "text-muted"}`}>
        {exhausted
          ? "All 5 slots used for today. Come back tomorrow."
          : `${clampedUsed} ${clampedUsed === 1 ? "letter" : "letters"} sent today`}
      </p>
    </div>
  );
}
