import { headers } from "next/headers";
import Link from "next/link";
import { LiveKpis } from "@/components/live-kpis";
import { LiveLeaderboard } from "@/components/live-leaderboard";
import { QrCard } from "@/components/qr-card";
import { ResetDemo } from "@/components/reset-demo";
import { CrowdMap } from "@/components/night-map";
import { QuestFunnels } from "@/components/quest-funnels";
import { getBoard } from "@/lib/board";
import { FIT_SHARE, FITS, OUTCOME_ORDER, OUTCOMES } from "@/lib/clip-facts";
import { getCrowd, getLeaderboard, getSocialTotals, getTotals } from "@/lib/data";
import { festivalCrowd } from "@/lib/festival-crowd";
import { getScope } from "@/lib/scope";
import { num } from "@/lib/triage";

export default async function Overview() {
  const { role, brand, brandId } = await getScope();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const appUrl = `${proto}://${host}/app/quests`;

  const [totals, leaders, board, social, crowd] = await Promise.all([getTotals(brandId), getLeaderboard(8), getBoard(brandId), getSocialTotals(), getCrowd()]);
  const recent = board.items.slice(0, 8);
  const usable = board.totals.clips - board.totals.lanes.drop;
  // The brand's own challenges first.
  const perQuest = [...board.perQuest].sort((a, b) => Number(a.quest.brand.is_festival) - Number(b.quest.brand.is_festival));
  // The organizer sees the crowd at festival scale; a sponsor never sees where people were.
  const fc = role === "admin" ? festivalCrowd(crowd.zones.map((z) => ({ id: z.zone.id, minutes: z.minutes })), crowd.people) : null;
  // Where the brand's clips can go, for the whole festival (same rules as the clip gallery).
  const fits = FITS.map((p) => ({ p, n: Math.round(OUTCOME_ORDER.reduce((a, l) => a + board.totals.lanes[l] * FIT_SHARE[l][p], 0)) }));

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-muted">{role === "sponsor" ? brand?.name : "Organizator"}</div>
          <h1 className="font-display text-3xl font-black">Azi pe plajă</h1>
        </div>
        <Link href="/dashboard/brief" className="glow rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-black">
          + Brief nou
        </Link>
      </header>

      <LiveKpis funnel={board.totals} initial={totals} brand={role === "sponsor" ? brand?.slug : undefined} />

      <section className="grid gap-4 xl:grid-cols-[1fr_1.25fr]">
        <div className="rounded-3xl bg-surface p-5">
          <h2 className="font-display text-lg font-bold">Comunitatea din aplicație</h2>
          <p className="mt-1 text-xs text-muted">Oamenii vin în gașcă, se împrietenesc la festival și se încurajează în feed.</p>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Mini v={social.crews} l="gășci" />
            <Mini v={social.met} l="prietenii noi la festival" />
            <Mini v={social.reactions} l="🔥 în feed" />
          </div>
          <div className="mt-5 rounded-2xl bg-surface-2 p-4">
            <div className="text-xs font-semibold uppercase tracking-widest text-muted">Drepturi pe conținut</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-3xl font-black text-ok">{num(usable)}</span>
              <span className="text-sm text-muted">clipuri pe care le poți folosi în social, conform termenilor</span>
            </div>
            <p className="mt-2 text-xs text-muted">
              {social.hidden} ascunse din feed de autor (încă folosibile) · {social.deleted} șterse de autor, scoase automat de peste tot.
            </p>
          </div>
        </div>
        {fc ? (
          <div className="grid grid-cols-[1fr_200px] gap-5 rounded-3xl bg-surface p-5">
            <div>
              <h2 className="font-display text-lg font-bold">Pe plajă {fc.live ? "acum" : "aseară"}</h2>
              <p className="mt-1 text-xs text-muted">
                {num(fc.scanned)} bilete scanate azi · vârf de {num(fc.peak.onSite)} oameni la {fc.peak.label}. Doar organizatorul vede harta.
              </p>
              <ul className="mt-4 space-y-3 text-sm">
                {fc.hours[fc.start].zones.slice(0, 6).map((z) => (
                  <li key={z.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="whitespace-nowrap font-semibold">{z.name}</span>
                      <span className="whitespace-nowrap text-xs tabular-nums text-muted">
                        {num(z.people)} · {Math.round(z.full * 100)}% plin
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div className={`h-full rounded-full ${z.full >= 0.85 ? "bg-bad" : z.full >= 0.65 ? "bg-wait" : "bg-brand"}`} style={{ width: `${Math.min(100, z.full * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
              <Link href="/dashboard/live" className="mt-4 inline-block text-sm font-semibold text-brand">
                Deschide harta festivalului →
              </Link>
            </div>
            <CrowdMap
              zones={fc.hours[fc.start].zones.map((z) => ({ zone: { id: z.id, x: z.x, y: z.y, r: z.r, name: z.name }, visitors: z.people, minutes: z.people }))}
              className="aspect-[360/520] self-start"
            />
          </div>
        ) : (
          <div className="rounded-3xl bg-surface p-5">
            <h2 className="font-display text-lg font-bold">Unde merg clipurile voastre</h2>
            <p className="mt-1 text-xs text-muted">Din toate clipurile primite, verificate automat: câte pot merge pe fiecare canal, conform termenilor.</p>
            <ul className="mt-4 space-y-3 text-sm">
              {fits.map(({ p, n }) => (
                <li key={p}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold">{p}</span>
                    <span className="text-xs tabular-nums text-muted">{num(n)} clipuri</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${(n / Math.max(1, ...fits.map((x) => x.n))) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <Link href="/dashboard/review" className="mt-4 inline-block text-sm font-semibold text-brand">
              Vezi clipurile →
            </Link>
          </div>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section>
            <h2 className="font-display text-lg font-bold">Pe fiecare provocare</h2>
            <p className="mb-3 mt-1 text-xs text-muted">Câți au văzut-o în aplicație, câți au deschis-o, câți au filmat și câte clipuri sunt gata de postat după verificarea automată.</p>
            <QuestFunnels list={perQuest} showBrand={role !== "sponsor"} />
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Ultimele clipuri</h2>
              <Link href="/dashboard/review" className="text-sm font-semibold text-brand">
                Toate cele {num(board.totals.clips)} →
              </Link>
            </div>
            <div className="grid grid-cols-4 gap-3 lg:grid-cols-8">
              {recent.map((c) => (
                <div key={c.id} className="relative aspect-[9/16] overflow-hidden rounded-xl bg-surface-2">
                  {c.poster && <img src={c.poster} alt="" className="h-full w-full object-cover" />}
                  <span className={`absolute right-1.5 top-1.5 rounded-full px-1.5 text-[10px] font-black tabular-nums text-black ${OUTCOMES[c.facts.lane].bg}`}>{c.facts.score}</span>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 p-1.5 text-[10px] font-semibold">{c.participantName}</div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <QrCard url={appUrl} />
          <section>
            <h2 className="font-display mb-3 text-lg font-bold">Clasament</h2>
            <LiveLeaderboard initial={leaders} />
          </section>
          {role === "admin" && <ResetDemo />}
        </aside>
      </div>
    </div>
  );
}

function Mini({ v, l }: { v: number; l: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 p-3">
      <div className="font-display text-2xl font-black">{v}</div>
      <div className="mt-0.5 text-[11px] leading-tight text-muted">{l}</div>
    </div>
  );
}
