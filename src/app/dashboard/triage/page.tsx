import { after } from "next/server";
import { TriageFunnel } from "@/components/triage-funnel";
import { TriageLanes, type LaneClip } from "@/components/triage-lanes";
import { readClipById } from "@/lib/auto-check";
import { readEnabled } from "@/lib/clip-read";
import { getClips, getQuests } from "@/lib/data";
import { getScope } from "@/lib/scope";
import { aiCost, HUMAN_SECONDS_PER_CLIP, keyElements, num, PARALLEL_READS, pct, ro, simulateArchive, usd, type KeyElement, type ScaleQuest } from "@/lib/triage";
import { pathOf, readOf, readStats } from "@/lib/triage-cache";

export default async function TriagePage() {
  const { role, brand, brandId } = await getScope();
  const [quests, clips] = await Promise.all([getQuests({ brandId }), getClips({ brandId, limit: 200 })]);

  const scale: ScaleQuest[] = quests.map((q) => ({
    id: q.id,
    code: q.code,
    title: q.title,
    emoji: q.emoji,
    brandName: q.brand.is_festival ? "Beach, Please!" : q.brand.name,
    brandColor: q.brand.color,
    isFestival: q.brand.is_festival,
    wanted: q.clips_wanted,
    crewMin: q.crew_min,
    elements: keyElements(q),
  }));
  const archive = simulateArchive(scale);
  const cost = aiCost(archive, readStats.tokens);
  const hoursAll = (archive.uploads * HUMAN_SECONDS_PER_CLIP) / 3600;
  const hoursLeft = (archive.lanes.review * HUMAN_SECONDS_PER_CLIP) / 3600;
  const aiMinutes = (cost.deepRead * (readStats.avgMs / 1000)) / PARALLEL_READS / 60;

  const elements: Record<string, KeyElement[]> = Object.fromEntries(scale.map((q) => [q.id, q.elements]));
  const real: LaneClip[] = clips.map((c) => ({
    id: c.id,
    url: c.url,
    poster: c.poster,
    frames: c.frames,
    questId: c.questId,
    questTitle: c.questTitle,
    questEmoji: c.questEmoji,
    participantName: c.participantName,
    isSeed: c.isSeed,
    read: readOf(pathOf(c.url)),
  }));

  // Clips that arrived before automatic reads existed get read now, in the background; the
  // lanes below refresh themselves until they are in.
  const unread = real.filter((c) => !c.read && c.frames.length);
  if (readEnabled && unread.length) after(() => Promise.allSettled(unread.slice(0, 8).map((c) => readClipById(c.id))));

  const who = role === "sponsor" ? brand?.name : "Organizator";
  const sponsorQuests = [...archive.perQuest].sort((a, b) => Number(a.quest.isFestival) - Number(b.quest.isFestival));

  return (
    <div className="space-y-8">
      <header>
        <div className="text-xs font-semibold uppercase tracking-widest text-muted">Triere AI · {who}</div>
        <h1 className="font-display mt-1 text-4xl font-black">
          Din {ro(archive.uploads, "clip", "clipuri")}, <span className="text-ok">{num(archive.lanes.post)}</span> gata de postat
        </h1>
        <p className="mt-3 max-w-3xl text-muted">
          Publicul filmează mult, dar puțin se poate posta. AI-ul se uită la fiecare clip, înțelege ce e în el și caută exact ce a cerut brandul.
          Omul vede doar ce e la limită.
        </p>
        <SimNote />
      </header>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Tile big={num(archive.uploads)} label="clipuri încărcate" sub={`${archive.days} zile · ${ro(quests.length, "misiune", "misiuni")} · ~${ro(archive.people, "om", "oameni")}`} />
        <Tile
          big={num(archive.lanes.post)}
          label="gata de postat"
          sub={`${pct(archive.lanes.post / archive.uploads)} din tot ce s-a încărcat`}
          accent="text-ok"
        />
        <Tile
          big={hoursLeft < 1 ? "< 1 oră" : ro(hoursLeft, "oră", "ore")}
          label={`de muncă pentru un om, în loc de ${num(hoursAll)}`}
          sub={`${ro(archive.lanes.review, "clip", "clipuri")} la limită, ${HUMAN_SECONDS_PER_CLIP} s fiecare. AI-ul le citește pe toate în ~${num(aiMinutes)} min.`}
        />
        <Tile
          big={usd(cost.total)}
          label={`cost AI · ${usd(cost.perClip)} pe clip`}
          sub="Claude Haiku 5.5 citește fiecare clip singur, când ajunge. Tokeni măsurați pe clipurile reale."
        />
      </section>

      <TriageFunnel stages={archive.stages} lanes={archive.lanes} />

      <section className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="rounded-3xl bg-surface p-5">
          <Title title="Ce caută fiecare brand" sub="Elementele cheie din brief și cât de des le găsește AI-ul în clipurile care sunt pe temă." />
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {sponsorQuests.map((q) => (
              <div key={q.quest.id} className="rounded-2xl bg-surface-2 p-4">
                <div className="flex items-start gap-3">
                  <span className="text-2xl leading-none">{q.quest.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold leading-tight">{q.quest.title}</div>
                    <div className="flex items-center gap-1.5 text-xs text-muted">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: q.quest.brandColor }} />
                      {q.quest.brandName}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl text-ok">{num(q.lanes.post)}</div>
                    <div className="text-[10px] leading-tight text-muted">gata · cerute {q.quest.wanted}</div>
                  </div>
                </div>
                <ul className="mt-3 space-y-2">
                  {q.elementRates.map((e) => (
                    <li key={e.name} title={`${e.name}: în ${pct(e.rate)} din clipurile pe temă`}>
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className={e.required ? "" : "text-muted"}>
                          {e.name}
                          {e.brand && <span className="ml-1.5 rounded bg-white/10 px-1 py-px text-[9px] font-bold uppercase tracking-wide text-muted">brand</span>}
                          {!e.required && <span className="ml-1.5 text-[10px] text-muted">bonus</span>}
                        </span>
                        <span className="tabular-nums text-muted">{pct(e.rate)}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
                        <div className="h-full rounded-full bg-brand-2" style={{ width: pct(e.rate) }} />
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 text-[11px] text-muted">
                  {num(q.uploads)} încărcate · {num(q.lanes.review)} la limită · {num(q.lanes.archive)} în arhivă
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-surface p-5">
          <Title title="Ce a văzut AI-ul în clipuri" sub="Ce recunoaște în cadre, numărat pe toată arhiva. Pe asta se sprijină fiecare decizie." />
          <ul className="mt-4 space-y-2.5">
            {archive.seen.slice(0, 14).map((s) => (
              <li key={s.label} title={`${s.label}: ${num(s.n)} clipuri`}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span>{s.label}</span>
                  <span className="tabular-nums text-xs text-muted">{num(s.n)}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-brand-2" style={{ width: `${(s.n / archive.seen[0].n) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <TriageLanes clips={real} elements={elements} aiOn={readEnabled} model={readStats.model} />
    </div>
  );
}

function SimNote() {
  return (
    <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-2xl bg-surface px-3 py-2 text-xs text-muted">
      <span className="rounded-full bg-wait/15 px-2 py-0.5 font-bold text-wait">Simulare</span>
      Cifrele mari simulează 3 zile de festival pornind de la misiunile reale. Clipurile de la final sunt reale și chiar au fost citite de Claude.
    </div>
  );
}

function Tile({ big, label, sub, accent }: { big: string; label: string; sub: string; accent?: string }) {
  return (
    <div className="rounded-3xl bg-surface p-5">
      <div className={`font-display text-4xl font-black ${accent ?? ""}`}>{big}</div>
      <div className="mt-1 text-sm font-semibold">{label}</div>
      <div className="mt-2 text-xs text-muted">{sub}</div>
    </div>
  );
}

function Title({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <p className="mt-1 text-xs text-muted">{sub}</p>
    </div>
  );
}
