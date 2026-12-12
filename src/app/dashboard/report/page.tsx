import { Music2, ShieldCheck, Trophy } from "lucide-react";
import { getBoard } from "@/lib/board";
import { getPrizeUptake, getTotals, getVariants } from "@/lib/data";
import { DEMO_NOTE } from "@/lib/sponsors";
import { getScope } from "@/lib/scope";
import { num, pct } from "@/lib/triage";
import { eur, ink } from "@/lib/ui";

const UGC_MARKET_EUR = 140; // average UGC clip price (Collabstr, ~154 USD), as a market anchor

export default async function ReportPage() {
  const { sponsor, brand } = await getScope();
  const target = brand ?? sponsor!;
  const [totals, board, variants, uptake] = await Promise.all([getTotals(target.id), getBoard(target.id), getVariants(target.id), getPrizeUptake(target.id)]);
  const t = board.totals;
  // Views in the app feed: the real clips' average, over every clip that went to the feed.
  // (Where people walked is the organizer's; the sponsor report sticks to their clips.)
  const inFeed = board.items.filter((c) => c.inFeed && c.status === "approved" && c.views > 0);
  const avgViews = inFeed.length ? inFeed.reduce((a, c) => a + c.views, 0) / inFeed.length : 0;
  const views = Math.round(avgViews * (t.lanes.post + t.lanes.review));
  // Everyone in a usable clip; a crew challenge puts at least crew_min people in each clip.
  const faces = board.perQuest.reduce((a, p) => a + (p.total.clips - p.total.lanes.drop) * Math.max(1, p.quest.crew_min), 0);
  const crewClips = board.perQuest.filter((p) => p.quest.crew_min > 1).reduce((a, p) => a + p.total.clips, 0);
  const best = board.items
    .filter((c) => c.facts.lane === "post")
    .sort((a, b) => b.facts.score - a.facts.score)
    .slice(0, 5);
  const costPerClip = t.lanes.post ? Number(target.budget_eur) / t.lanes.post : null;
  const winner = variants.filter((v) => v.views > 0).sort((a, b) => b.score - a.score)[0];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-muted">Raport sponsor · Ziua 2</div>
          <h1 className="font-display text-3xl font-black">
            <span style={{ color: target.color }}>{target.name}</span> × Beach, Please!
          </h1>
        </div>
        <div className="rounded-2xl bg-surface px-4 py-2 text-right text-sm">
          Buget activare: <b>{eur(Number(target.budget_eur))}</b>
        </div>
      </header>

      <section className="grid gap-3 md:grid-cols-4">
        <Big label="Au filmat" value={num(t.people)} sub={`din ${num(t.seen)} care au văzut dares`} />
        <Big label="Clipuri primite" value={num(t.clips)} sub="toate verificate automat de AI" />
        <Big label="Gata de postat" value={num(t.lanes.post)} sub={`${pct(t.lanes.post / Math.max(1, t.clips))} din clipuri · încă ${num(t.lanes.review)} de confirmat`} accent="text-ok" />
        <div className="rounded-3xl p-5" style={{ background: target.color, color: ink(target.color) }}>
          <div className="font-display text-3xl font-black">{costPerClip ? eur(costPerClip) : "—"}</div>
          <div className="mt-1 text-sm font-semibold">cost pe clip gata de postat</div>
          <div className="mt-2 text-xs opacity-70">Un clip UGC pe piață: ~{UGC_MARKET_EUR} EUR{costPerClip && costPerClip < UGC_MARKET_EUR ? ` · ${Math.round((1 - costPerClip / UGC_MARKET_EUR) * 100)}% mai ieftin` : ""}</div>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-4">
        <Big label="🔥 date de public în feed" value={totals.fires ?? 0} sub="oameni care au văzut și au reacționat" />
        <Big label="Oameni în clipurile voastre" value={num(faces)} sub={`${num(crewClips)} clipuri făcute în gașcă`} />
        <Big label="Filmate fără semnal" value={totals.offline ?? 0} sub="urcate automat când a revenit netul" />
        <Big label="Vizualizări în feed" value={num(views)} sub={`în medie ${num(avgViews)} pe clip, din clipurile reale`} />
      </section>

      {uptake.length > 0 && (
        <section>
          <h2 className="font-display mb-1 text-lg font-bold">Premiile voastre, în mâna publicului</h2>
          <p className="mb-3 text-sm text-muted">Fiecare premiu se ridică de la standul vostru cu un cod din aplicație: știți exact cine a venit și pentru ce.</p>
          <div className="grid gap-3 md:grid-cols-3">
            {uptake.map((u) => (
              <div key={u.title + u.how} className="flex items-center gap-3 rounded-3xl bg-surface p-4">
                <span className="text-3xl">{u.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{u.title}</div>
                  <div className="text-xs text-muted">
                    {u.how}
                    {u.stock != null && ` · stoc ${u.stock}`}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-2xl font-black">{u.people}</div>
                  <div className="text-[10px] text-muted">oameni</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="font-display mb-3 text-lg font-bold">Pe dares</h2>
        <div className="overflow-hidden rounded-3xl bg-surface">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="p-4">Dare</th>
                <th className="p-4">Cerute</th>
                <th className="p-4">Au văzut</th>
                <th className="p-4">Au filmat</th>
                <th className="p-4">Clipuri</th>
                <th className="p-4">Gata de postat</th>
                <th className="p-4">Livrat</th>
              </tr>
            </thead>
            <tbody>
              {board.perQuest.map(({ quest: q, total: r }) => (
                <tr key={q.id} className="border-t border-line">
                  <td className="p-4 font-semibold">
                    {q.emoji} {q.title}
                    {q.crew_min > 1 && (
                      <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-bold text-muted">
                        gașcă {q.crew_min}+
                      </span>
                    )}
                  </td>
                  <td className="p-4">{q.clips_wanted}</td>
                  <td className="p-4 tabular-nums">{num(r.seen)}</td>
                  <td className="p-4 tabular-nums">{num(r.people)}</td>
                  <td className="p-4 tabular-nums">{num(r.clips)}</td>
                  <td className="p-4 font-bold tabular-nums text-ok">{num(r.lanes.post)}</td>
                  <td className="p-4">
                    <div className="h-2 w-32 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full" style={{ width: `${Math.min(100, (r.lanes.post / q.clips_wanted) * 100)}%`, background: target.color }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-display mb-3 text-lg font-bold">Top 5 clipuri</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {best.map((c, i) => (
            <div key={c.id} className="overflow-hidden rounded-2xl bg-surface">
              <video src={c.url} poster={c.poster ?? undefined} muted loop playsInline autoPlay className="aspect-[9/16] w-full object-cover" />
              <div className="p-3 text-xs">
                <div className="font-bold">
                  #{i + 1} · scor {c.facts.score}
                </div>
                <div className="text-muted">
                  Calitate {c.facts.video.quality.toLowerCase()} · {c.questTitle}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        <Note icon={<ShieldCheck size={18} className="text-ok" />} title="Brand verificat în cadru">
          Fiecare clip e verificat automat de AI când ajunge: produsul în cadru, tema, calitatea, siguranța.
        </Note>
        <Note icon={<Music2 size={18} className="text-brand" />} title="Fără probleme de drepturi">
          Sunetul original (piesele de pe scenă) e scos din toate montajele.
        </Note>
        <Note icon={<Trophy size={18} className="text-brand-2" />} title="Promo testat pe public">
          {winner
            ? `Varianta ${winner.label} a câștigat: clipurile ei au luat ${num(winner.likes)} 🔥 din ${num(winner.views)} vizionări în feed.`
            : "Testul în feed pornește după montaj."}
        </Note>
      </section>
      <p className="text-[11px] text-muted">{DEMO_NOTE}</p>
    </div>
  );
}

function Big({ label, value, sub, accent = "" }: { label: string; value: number | string; sub?: string; accent?: string }) {
  return (
    <div className="rounded-3xl bg-surface p-5">
      <div className={`font-display text-4xl font-black ${accent}`}>{value}</div>
      <div className="mt-1 text-sm text-muted">{label}</div>
      {sub && <div className="mt-2 text-xs text-muted">{sub}</div>}
    </div>
  );
}

function Note({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl bg-surface p-5">
      <div className="flex items-center gap-2 font-semibold">
        {icon} {title}
      </div>
      <p className="mt-2 text-sm text-muted">{children}</p>
    </div>
  );
}
