import { FESTIVAL, headliners, lineup } from "@/lib/festival";

const years = ["2027", "2026", "2025", "2024", "2023"];

export default function Lineup() {
  return (
    <div className="pt-8">
      <header className="px-5 text-center">
        <h1 className="font-display text-[64px]">Line-up</h1>
        <div className="font-heavy mt-1 text-sm text-brand">{FESTIVAL.dates}</div>
        <div className="caps mt-1 text-[10px] text-muted">{FESTIVAL.place}, Black Sea Coast</div>
      </header>

      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto px-5">
        {years.map((y, i) => (
          <span
            key={y}
            className={`caps shrink-0 rounded-full px-4 py-2 text-[11px] ${i === 0 ? "bg-brand text-black" : "btn-quiet text-white/70"}`}
          >
            {y}
          </span>
        ))}
      </div>

      {/* Headliners: big photo cards with the name set in the poster face. */}
      <section className="mt-5 grid grid-cols-2 gap-3 px-5">
        {headliners.map((h, i) => (
          <div key={h.artist} className={`card relative overflow-hidden rounded-3xl ${i === 0 ? "col-span-2 aspect-[4/3]" : "aspect-[3/4]"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={h.photo} alt={h.artist} className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
            <div className={`font-display absolute inset-x-3 bottom-3 ${i === 0 ? "text-5xl" : "text-3xl"}`}>{h.artist}</div>
          </div>
        ))}
        <div className="card col-span-2 flex items-center gap-4 rounded-3xl p-4">
          <div className="font-display grid h-14 w-14 place-items-center rounded-2xl bg-surface-3 text-3xl text-brand">?</div>
          <div>
            <div className="font-heavy text-sm">More names to be announced</div>
            <div className="caps mt-1 text-[10px] text-brand-2">Next reveal · coming soon</div>
          </div>
        </div>
      </section>

      {/* Day schedule */}
      <section className="mt-9 px-5">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="font-heavy text-[22px] leading-none">Program</h2>
          <div className="caps text-[10px] text-muted">Ziua 2 · 8 July</div>
        </div>
        <div className="space-y-2.5">
          {lineup.map((a) => (
            <div key={a.artist} className="card flex items-center gap-3 rounded-2xl p-2.5 pr-4">
              {a.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.photo} alt="" className="h-14 w-14 rounded-xl object-cover" />
              ) : (
                <div className="font-display grid h-14 w-14 place-items-center rounded-xl bg-surface-3 text-xl text-brand">
                  {a.artist.split(" ").map((w) => w[0]).join("")}
                </div>
              )}
              <div className="flex-1">
                <div className="font-display text-2xl">{a.artist}</div>
                <div className={`caps text-[9px] ${a.stage === "Main Stage" ? "text-brand" : "text-brand-2"}`}>{a.stage}</div>
              </div>
              <div className="font-display text-2xl">{a.time}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
