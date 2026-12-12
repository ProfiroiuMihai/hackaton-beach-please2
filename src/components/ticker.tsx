// Green scrolling strip from the top of the Beach, Please! app ("SECURE YOUR TICKET NOW ▼ ...").
export function Ticker({ items }: { items: string[] }) {
  const row = items.flatMap((t) => [t, "▼"]);
  return (
    <div className="overflow-hidden bg-brand py-1.5 text-black" aria-label={items.join(", ")}>
      <div className="ticker font-heavy text-[11px] leading-none" aria-hidden>
        {[0, 1].map((k) => (
          <span key={k} className="flex shrink-0 gap-2 pr-2">
            {[...row, ...row].map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
