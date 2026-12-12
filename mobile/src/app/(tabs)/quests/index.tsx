import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Check, ChevronRight, Clock, Flame, Plus, Users, Vote } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { AiPick } from "@/components/ai-pick";
import { LiveLeaderboard } from "@/components/live-leaderboard";
import { QuestsNav } from "@/components/quests-nav";
import { Avatar, Btn, Card, ErrorView, Fade, HList, Loading, Pill, Screen, T, Tap } from "@/components/ui";
import { media, useApi } from "@/lib/api";
import { bestPrize, prizeRule, questCover, rewardPhoto } from "@/lib/festival";
import { compact, crewSize, isOver, plural, timeLeft } from "@/lib/format";
import { useNet } from "@/lib/net";
import type { Clip, CrewRow, LeaderRow, Participant, QuestCard, Reward } from "@/lib/types";
import { C } from "@/theme";

type Data = {
  me: Participant | null;
  quests: QuestCard[];
  rewards: Reward[];
  variants: number;
  board: LeaderRow[];
  crews: CrewRow[];
  stats: { confirmed: number; provisional: number } | null;
  done: string[];
  trending: Clip[];
};

// Crew tiers the festival uses: solo, 2, 5, 10.
const SIZES = [
  { id: "toate", label: "Toate", test: () => true },
  { id: "voi", label: "Pentru voi", test: (n: number, crew: number) => n <= Math.max(1, crew) },
  { id: "solo", label: "Solo", test: (n: number) => n === 1 },
  { id: "duo", label: "Cu 2", test: (n: number) => n >= 2 && n < 5 },
  { id: "gasca", label: "Gașcă 5+", test: (n: number) => n >= 5 && n < 10 },
  { id: "trib", label: "Trib 10+", test: (n: number) => n >= 10 },
];

export default function QuestsScreen() {
  const { data, error, reload } = useApi<Data>("quests");
  const [pulling, setPulling] = useState(false);
  const pull = async () => {
    setPulling(true);
    await reload();
    setPulling(false);
  };
  const { synced } = useNet();
  const [sizeId, setSizeId] = useState("toate");
  const [boardKind, setBoardKind] = useState<"gasti" | "oameni">("gasti");

  // Clips that waited on the phone just went up: points changed.
  useEffect(() => {
    if (synced) reload();
  }, [synced, reload]);

  const view = useMemo(() => {
    if (!data) return null;
    const { me, quests, crews, stats } = data;
    const crew = me?.crew_id ? crews.find((c) => c.id === me.crew_id) : undefined;
    const crewCount = crew?.members.length ?? 1;
    const myPoints = stats ? stats.confirmed + stats.provisional : 0;
    const done = new Set(data.done);
    const size = SIZES.find((s) => s.id === sizeId) ?? SIZES[0];
    // Challenges with an artist you like (profile: favourites and "Merg la") come first.
    const liked = new Set([...(me?.fav_artists ?? []), ...(me?.going ?? [])]);
    const fan = (q: QuestCard) => Boolean(q.target?.artist && liked.has(q.target.artist));
    const shown = quests
      .filter((q) => size.test(q.crew_min, crewCount))
      // Ended ones last, then the ones you already did; artists you like first within each.
      .sort(
        (a, b) =>
          Number(isOver(a.deadline)) - Number(isOver(b.deadline)) || Number(done.has(a.id)) - Number(done.has(b.id)) || Number(fan(b)) - Number(fan(a)),
      );
    // What a slightly bigger crew would unlock (shown under "Pentru voi").
    const nextTier = [2, 5, 10].find((n) => n > crewCount);
    const unlock = nextTier ? quests.filter((q) => q.crew_min > crewCount && q.crew_min <= nextTier) : [];
    return { crew, crewCount, myPoints, done, size, shown, nextTier, unlock, fan };
  }, [data, sizeId]);

  if (!data || !view) return error ? <ErrorView error={error} onRetry={reload} /> : <Loading />;
  const { me, crews, rewards, variants, board, stats, trending } = data;
  const { crew, crewCount, myPoints, done, size, shown, nextTier, unlock, fan } = view;

  return (
    <Screen onRefresh={pull} refreshing={pulling}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
          <View>
            <T v="caps" size={10} color={C.brand}>
              Beach, Please! · ziua 2
            </T>
            <T v="display" size={48} style={{ marginTop: 4 }}>
              Quests
            </T>
          </View>
          {me ? (
            <Tap href="/me">
              <Card style={{ borderRadius: 16, paddingHorizontal: 16, paddingVertical: 8, alignItems: "flex-end" }}>
                <T v="display" size={24} color={C.brand} style={{ lineHeight: 26 }}>
                  {myPoints}
                </T>
                <T v="semibold" size={10} color={C.muted} style={{ marginTop: 4 }}>
                  {stats?.provisional ? `${stats.provisional} în așteptare` : "puncte"}
                </T>
              </Card>
            </Tap>
          ) : (
            <Btn title="Intră în joc" size={14} href={{ pathname: "/join", params: { next: "/quests" } }} style={{ borderRadius: 999, paddingVertical: 10 }} />
          )}
        </View>
        <View style={{ marginTop: 16 }}>
          <QuestsNav />
        </View>
      </View>

      {!me && (
        <View style={{ paddingHorizontal: 20 }}>
          <Card style={{ padding: 20 }}>
            <T v="display" size={30}>
              Cum merge
            </T>
            <View style={{ marginTop: 16, gap: 12 }}>
              {[
                ["Alegi o misiune", "de la festival sau de la un sponsor"],
                ["O filmezi cu camera ta", "sau alegi un clip din galerie. Merge și fără semnal."],
                ["Primești puncte pe loc", "le schimbi pe premii, iar la final primești filmul nopții tale"],
              ].map(([a, b], i) => (
                <View key={a} style={{ flexDirection: "row", gap: 12 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" }}>
                    <T v="display" size={18} color="#000">
                      {i + 1}
                    </T>
                  </View>
                  <T size={14} style={{ flex: 1, lineHeight: 19 }}>
                    <T v="bold" size={14}>
                      {a}
                    </T>{" "}
                    <T size={14} color={C.muted}>
                      {b}
                    </T>
                  </T>
                </View>
              ))}
            </View>
          </Card>
        </View>
      )}

      {me && (
        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          {crew ? (
            <Tap href="/quests/crew">
              <Card style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14 }}>
                <CrewThumb crew={crew} size={48} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T v="bold" size={15} numberOfLines={1}>
                    {crew.name}
                  </T>
                  <T size={12} color={C.muted}>
                    {plural(crew.members.length, "om", "oameni")} · locul {crew.rank} din {crews.length} · {crew.points} pct
                  </T>
                </View>
                <View style={{ flexDirection: "row" }}>
                  {crew.members.slice(0, 4).map((m, i) => (
                    <View key={m.id} style={{ marginLeft: i ? -8 : 0 }}>
                      <Avatar name={m.name} color={m.color} photo={m.photo} size={28} ring={C.surface} />
                    </View>
                  ))}
                  <View
                    style={{
                      marginLeft: -8,
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: "#2a2b2a",
                      borderWidth: 2,
                      borderColor: C.surface,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Plus size={13} color={C.text} />
                  </View>
                </View>
              </Card>
            </Tap>
          ) : (
            <Tap
              href="/quests/crew"
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                borderRadius: 24,
                padding: 16,
                backgroundColor: "rgba(226,76,248,0.15)",
                borderWidth: 1,
                borderColor: "rgba(226,76,248,0.4)",
              }}
            >
              <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: C.brand2, alignItems: "center", justifyContent: "center" }}>
                <Users size={22} color="#000" />
              </View>
              <View style={{ flex: 1 }}>
                <T v="bold" size={15}>
                  Vino cu gașca
                </T>
                <T size={12} color="rgba(255,255,255,0.75)" style={{ lineHeight: 16 }}>
                  Apropiați telefoanele și deblocați quest-urile mari. Punctele ajung la toți.
                </T>
              </View>
              <ChevronRight size={18} color={C.brand2} />
            </Tap>
          )}
          <AiPick size={crewCount} />
        </View>
      )}

      {trending.length > 0 && (
        <View style={{ marginTop: 28 }}>
          <View style={{ marginBottom: 12, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 20 }}>
            <T v="heavy" size={14}>
              Acum în feed 🔥
            </T>
            <Tap href="/quests/feed">
              <T v="caps" size={10} color={C.brand}>
                Deschide feed
              </T>
            </Tap>
          </View>
          <HList gap={10}>
            {trending.map((c) => (
              <Tap
                key={c.id}
                href={{ pathname: "/quests/feed", params: { clip: c.id } }}
                style={{ width: 104, aspectRatio: 9 / 16, borderRadius: 16, overflow: "hidden", backgroundColor: C.surface2 }}
              >
                {c.poster && <Image source={{ uri: c.poster }} style={{ width: "100%", height: "100%" }} contentFit="cover" />}
                <LinearGradient colors={["transparent", "rgba(0,0,0,0.9)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 8, paddingTop: 24 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <Flame size={12} color={C.fire} />
                    <T v="extrabold" size={12}>
                      {c.fires}
                    </T>
                  </View>
                  <T size={10} color="rgba(255,255,255,0.75)" numberOfLines={1}>
                    {c.questTitle}
                  </T>
                </LinearGradient>
              </Tap>
            ))}
          </HList>
        </View>
      )}

      <View style={{ marginTop: 28 }}>
        <T v="heavy" size={14} style={{ marginBottom: 12, paddingHorizontal: 20 }}>
          Misiuni live
        </T>
        <HList gap={8} style={{ marginBottom: 16 }}>
          {SIZES.filter((s) => s.id !== "voi" || crewCount > 1).map((s) => {
            const on = s.id === size.id;
            return (
              <Pressable
                key={s.id}
                onPress={() => setSizeId(s.id)}
                style={{ borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: on ? "#fff" : "rgba(255,255,255,0.06)" }}
              >
                <T v="bold" size={13} color={on ? "#000" : "rgba(255,255,255,0.75)"}>
                  {s.id === "voi" ? `Pentru voi · ${crewCount}` : s.label}
                </T>
              </Pressable>
            );
          })}
        </HList>
        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          {shown.map((q) => (
            <QuestRow key={q.id} q={q} did={done.has(q.id)} fits={me ? q.crew_min <= crewCount : false} fan={fan(q)} />
          ))}
          {shown.length === 0 && (
            <Card style={{ padding: 24 }}>
              <T size={14} color={C.muted} style={{ textAlign: "center" }}>
                Nicio misiune de mărimea asta acum.
              </T>
            </Card>
          )}
          {size.id === "voi" && nextTier && unlock.length > 0 && (
            <Tap
              href="/quests/crew"
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                borderRadius: 24,
                borderWidth: 1,
                borderStyle: "dashed",
                borderColor: "rgba(0,255,0,0.4)",
                padding: 16,
              }}
            >
              <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: "rgba(0,255,0,0.15)", alignItems: "center", justifyContent: "center" }}>
                <Plus size={20} color={C.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="extrabold" size={13}>
                  Încă {nextTier - crewCount} în gașcă și deblocați {unlock.length === 1 ? "o misiune" : `${unlock.length} misiuni`}
                </T>
                <T size={13} color={C.muted}>
                  {unlock.map((q) => q.title).join(", ")} · până la +{Math.max(...unlock.map((q) => q.points))} pct de fiecare
                </T>
              </View>
              <ChevronRight size={18} color={C.brand} />
            </Tap>
          )}
        </View>
      </View>

      {variants > 0 && (
        <View style={{ marginTop: 24, paddingHorizontal: 20 }}>
          <Tap href="/vote" style={{ flexDirection: "row", alignItems: "center", gap: 16, borderRadius: 24, padding: 16, backgroundColor: C.brand2 }}>
            <Vote size={26} color="#000" />
            <View style={{ flex: 1 }}>
              <T v="extrabold" size={15} color="#000">
                Alege promo-ul de mâine
              </T>
              <T size={12} color="rgba(0,0,0,0.75)">
                AI-ul a montat {variants} variante din clipurile voastre
              </T>
            </View>
            <ChevronRight size={18} color="#000" />
          </Tap>
        </View>
      )}

      <View style={{ marginTop: 28, paddingHorizontal: 20 }}>
        <View style={{ marginBottom: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <T v="heavy" size={14}>
            Clasament live
          </T>
          <View style={{ flexDirection: "row", gap: 4, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.06)", padding: 4 }}>
            {(
              [
                ["gasti", "Gășci"],
                ["oameni", "Oameni"],
              ] as const
            ).map(([k, label]) => (
              <Pressable
                key={k}
                onPress={() => setBoardKind(k)}
                style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: boardKind === k ? "#fff" : "transparent" }}
              >
                <T v="bold" size={11} color={boardKind === k ? "#000" : "rgba(255,255,255,0.7)"}>
                  {label}
                </T>
              </Pressable>
            ))}
          </View>
        </View>
        {boardKind === "oameni" ? (
          <LiveLeaderboard initial={board} meId={me?.id} />
        ) : (
          <Card style={{ padding: 8 }}>
            {crews.slice(0, 6).map((c, i) => {
              const ours = c.id === crew?.id;
              return (
                <Tap
                  key={c.id}
                  href={{ pathname: "/g/[code]", params: { code: c.code } }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    borderRadius: 16,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    backgroundColor: ours ? "rgba(0,255,0,0.1)" : "transparent",
                    borderWidth: ours ? 1 : 0,
                    borderColor: "rgba(0,255,0,0.4)",
                  }}
                >
                  <T v="bold" size={14} color={C.muted} style={{ width: 24, textAlign: "center" }}>
                    {["🥇", "🥈", "🥉"][i] ?? i + 1}
                  </T>
                  <CrewThumb crew={c} size={36} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T v="semibold" size={14} numberOfLines={1}>
                      {c.name}
                      {ours ? (
                        <T size={12} color={C.brand}>
                          {" "}
                          (voi)
                        </T>
                      ) : null}
                    </T>
                    <T size={11} color={C.muted}>
                      {c.members.length} oameni
                    </T>
                  </View>
                  <T v="display" size={18}>
                    {c.points}
                  </T>
                </Tap>
              );
            })}
            {crews.length === 0 && (
              <T size={14} color={C.muted} style={{ padding: 16, textAlign: "center" }}>
                Încă nicio gașcă.
              </T>
            )}
          </Card>
        )}
      </View>

      <View style={{ marginTop: 28 }}>
        <T v="heavy" size={14} style={{ marginBottom: 12, paddingHorizontal: 20 }}>
          Premii
        </T>
        <HList>
          {rewards.map((r) => {
            const pct = Math.min(100, (myPoints / r.cost_points) * 100);
            return (
              <Card key={r.id} style={{ width: 160, padding: 0 }}>
                {rewardPhoto(r) ? (
                  <Image source={{ uri: media(rewardPhoto(r)) }} style={{ width: "100%", height: 96 }} contentFit="cover" accessibilityLabel={r.title} />
                ) : (
                  <T size={30} style={{ paddingHorizontal: 16, paddingTop: 16 }}>
                    {r.emoji}
                  </T>
                )}
                <View style={{ padding: 12, paddingTop: 10 }}>
                  <T v="semibold" size={14} numberOfLines={2} style={{ lineHeight: 17 }}>
                    {r.title}
                  </T>
                  <T v="bold" size={12} color={C.brand} style={{ marginTop: 8 }}>
                    {r.cost_points} pct
                  </T>
                  <View style={{ marginTop: 8, height: 4, borderRadius: 2, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.1)" }}>
                    <View style={{ height: "100%", width: `${pct}%`, backgroundColor: C.brand }} />
                  </View>
                  <T size={10} color={C.muted} style={{ marginTop: 6 }}>
                    {pct >= 100 ? "Îl poți lua acum" : `încă ${r.cost_points - myPoints} pct`}
                  </T>
                </View>
              </Card>
            );
          })}
        </HList>
      </View>
    </Screen>
  );
}

// A crew's photo, or its first members' faces when it has none.
function CrewThumb({ crew, size }: { crew: CrewRow; size: number }) {
  if (crew.photo)
    return <Image source={{ uri: crew.photo }} style={{ width: size, height: size, borderRadius: size / 3 }} contentFit="cover" transition={150} />;
  const two = crew.members.slice(0, 2);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: `${crew.color}22`, alignItems: "center", justifyContent: "center" }}>
      <View style={{ flexDirection: "row" }}>
        {two.map((m, i) => (
          <View key={m.id} style={{ marginLeft: i ? -size * 0.22 : 0 }}>
            <Avatar name={m.name} color={m.color} photo={m.photo} size={size * 0.56} ring={C.surface} />
          </View>
        ))}
      </View>
    </View>
  );
}

function QuestRow({ q, did, fits, fan }: { q: QuestCard; did: boolean; fits: boolean; fan: boolean }) {
  const cover = questCover(q);
  const sz = crewSize(q.crew_min);
  const left = timeLeft(q.deadline);
  const prize = prizeRule(q, q.people);
  const best = bestPrize(q);
  const ended = isOver(q.deadline);
  return (
    <Tap
      href={{ pathname: "/quests/[id]", params: { id: q.id } }}
      style={{ height: 192, borderRadius: 28, overflow: "hidden", backgroundColor: C.surface2, opacity: ended ? 0.55 : 1 }}
    >
      <Image source={{ uri: media(cover) }} style={{ position: "absolute", width: "100%", height: "100%" }} contentFit="cover" />
      <Fade colors={["rgba(0,0,0,0.1)", "rgba(0,0,0,0.45)", "#000"]} />
      <View style={{ position: "absolute", left: 12, right: 12, top: 12, flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Pill bg={q.brand.color}>{q.brand.is_festival ? "Festival" : q.brand.name}</Pill>
        <Pill bg="rgba(0,0,0,0.6)">
          <Users size={10} color={sz.tone} />
          <T v="caps" size={9} color={sz.tone}>
            {sz.label} {sz.short}
          </T>
        </Pill>
        {did ? (
          <Pill bg="#fff" style={{ marginLeft: "auto" }}>
            <Check size={10} strokeWidth={3} color="#000" />
            <T v="caps" size={9} color="#000">
              Făcut
            </T>
          </Pill>
        ) : fan ? (
          <Pill bg={C.brand2} style={{ marginLeft: "auto" }}>
            Îți place {q.target.artist}
          </Pill>
        ) : fits && q.crew_min > 1 ? (
          <Pill bg={C.brand} style={{ marginLeft: "auto" }}>
            Pentru voi
          </Pill>
        ) : null}
      </View>
      <View style={{ position: "absolute", left: 16, right: 16, bottom: 14 }}>
        {q.target?.artist && q.target.set ? (
          <T v="caps" size={10} color={C.brand2} style={{ marginBottom: 4 }}>
            {q.target.zone} · {q.target.set}
          </T>
        ) : null}
        {best && !ended ? (
          <T v="caps" size={10} color={C.wait} numberOfLines={1} style={{ marginBottom: 4 }}>
            🏆 {best.picked.length ? `${best.who} a ales câștigătorul` : `${best.who} alege cel mai bun clip`}
          </T>
        ) : null}
        <T v="display" size={32} style={{ lineHeight: 32 }}>
          {q.title}
        </T>
        <View style={{ marginTop: 8, flexDirection: "row", alignItems: "center", gap: 12 }}>
          <T v="display" size={20} color={C.brand}>
            +{q.points}
          </T>
          {q.people > 0 ? (
            <>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Flame size={12} color={C.fire} />
                <T v="semibold" size={12} color="rgba(255,255,255,0.85)">
                  {compact(q.fires)}
                </T>
              </View>
              <T v="semibold" size={12} color="rgba(255,255,255,0.85)">
                {q.people} {q.people === 1 ? "a făcut-o" : "au făcut-o"}
              </T>
            </>
          ) : null}
          {prize && !ended && (prize.limited || q.people === 0) ? (
            <View style={{ borderRadius: 999, backgroundColor: prize.limited ? "rgba(255,201,77,0.18)" : "rgba(0,255,0,0.15)", paddingHorizontal: 8, paddingVertical: 2 }}>
              <T v="semibold" size={11} color={prize.limited ? C.wait : C.brand}>
                {prize.short}
              </T>
            </View>
          ) : null}
          {left && (
            <View style={{ marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Clock size={11} color="rgba(255,255,255,0.7)" />
              <T v="semibold" size={12} color="rgba(255,255,255,0.7)">
                {left}
              </T>
            </View>
          )}
        </View>
      </View>
    </Tap>
  );
}
