import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  Clock,
  Flame,
  Gift,
  MapPin,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Capture, CAPTURE_SPACE } from "@/components/capture";
import { QuestTips } from "@/components/quest-tips";
import {
  Avatar,
  Btn,
  Card,
  ErrorView,
  Fade,
  HList,
  Loading,
  Pill,
  Screen,
  T,
  Tap,
} from "@/components/ui";
import { ApiError, media, useApi } from "@/lib/api";
import { bestPrize, prizeRule, questCover } from "@/lib/festival";
import { compact, crewSize, leftParts, plural } from "@/lib/format";
import { useSession } from "@/lib/session";
import type {
  Clip,
  CrewRow,
  Participant,
  Person,
  QuestWithBrand,
} from "@/lib/types";
import { C } from "@/theme";

type Data = {
  me: Participant | null;
  quest: QuestWithBrand;
  clips: Clip[];
  crew: CrewRow | null;
  friends: Person[];
  totals?: { fires: number; people: number };
};

// One quest: what to film, what the AI checks, how others did it, and the camera.
export default function QuestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me: session } = useSession();
  const { data, error, reload } = useApi<Data>(id ? `quest/${id}` : null);
  const insets = useSafeAreaInsets();
  // Pull-to-refresh spinner only for a pull, not for the reload on every focus.
  const [pulling, setPulling] = useState(false);
  const pull = async () => {
    setPulling(true);
    await reload();
    setPulling(false);
  };

  if (error instanceof ApiError && error.status === 404) return <Gone />;
  if (!data)
    return error ? <ErrorView error={error} onRetry={reload} /> : <Loading />;

  const { quest, clips, crew, friends } = data;
  const me = data.me ?? session;
  const cover = media(questCover(quest));
  const size = crewSize(quest.crew_min);
  // The sponsor's picks first, then the most 🔥.
  const top = [...clips]
    .sort(
      (a, b) =>
        Number(Boolean(b.wonBy)) - Number(Boolean(a.wonBy)) ||
        b.fires - a.fires,
    )
    .slice(0, 8);
  const doers = new Set(clips.flatMap((c) => c.people));
  // Everyone who did it, not just the clips loaded here: the same numbers as the quest card.
  const fires = data.totals?.fires ?? clips.reduce((a, c) => a + c.fires, 0);
  const people = data.totals?.people ?? doers.size;
  const prize = prizeRule(quest, people);
  const best = bestPrize(quest);
  const friendDoers = friends.filter((f) => doers.has(f.id));
  const done = me ? clips.some((c) => c.people.includes(me.id)) : false;
  // Friends who were in your own clip did it with you, not before you.
  const withMe = new Set(
    me
      ? clips.filter((c) => c.people.includes(me.id)).flatMap((c) => c.people)
      : [],
  );
  const together =
    done &&
    friendDoers.length > 0 &&
    friendDoers.every((f) => withMe.has(f.id));
  const names = friendDoers
    .slice(0, 2)
    .map((f) => f.name)
    .join(" și ");
  const left = leftParts(quest.deadline);
  const brandLabel = quest.brand.is_festival
    ? "Beach, Please!"
    : quest.brand.name;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Screen top={false} onRefresh={pull} refreshing={pulling}>
        <View style={{ height: 340, overflow: "hidden" }}>
          <Image
            source={{ uri: cover }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
          <Fade colors={["rgba(0,0,0,0.3)", "rgba(5,5,5,0.4)", C.bg]} />
          <Pressable
            onPress={() =>
              router.canGoBack() ? router.back() : router.navigate("/quests")
            }
            accessibilityLabel="Înapoi la quests"
            style={[s.back, { top: Math.max(insets.top, 16) }]}
          >
            <ArrowLeft size={18} color={C.text} />
          </Pressable>
          <View
            style={{ position: "absolute", left: 20, right: 20, bottom: 16 }}
          >
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Pill bg={quest.brand.color}>{brandLabel}</Pill>
              <Pill bg="rgba(0,0,0,0.6)">
                <Users size={11} color={size.tone} />
                <T v="caps" size={9} color={size.tone}>
                  {size.label} · {size.short}
                </T>
              </Pill>
              {done && <Pill bg="#fff">Făcut ✓</Pill>}
            </View>
            {quest.target?.artist && (
              <T v="caps" size={10} color={C.brand} style={{ marginTop: 10 }}>
                Concertul: {quest.target.set ?? quest.target.artist} · Main
                Stage
              </T>
            )}
            <T v="display" size={44} style={{ marginTop: 8, lineHeight: 44 }}>
              {quest.title}
            </T>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20 }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Stat
              value={`+${quest.points}`}
              label={quest.crew_min > 1 ? "pct de fiecare" : "puncte"}
              accent
            />
            <Stat
              value={left?.big ?? "—"}
              label={left?.small ?? "rămas"}
              icon={<Clock size={12} color={C.text} />}
            />
            {prize?.limited ? (
              <Stat value={String(prize.left)} label="premii rămase" />
            ) : people > 0 ? (
              <Stat
                value={compact(fires)}
                label={`🔥 · ${plural(people, "om", "oameni")}`}
              />
            ) : (
              <Stat value="0" label="au făcut-o încă" />
            )}
          </View>

          <T
            size={15}
            color="rgba(255,255,255,0.9)"
            style={{ marginTop: 20, lineHeight: 23 }}
          >
            {quest.description}
          </T>

          {friendDoers.length > 0 && (
            <View
              style={{
                marginTop: 16,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                borderRadius: 16,
                backgroundColor: "rgba(255,255,255,0.05)",
                padding: 12,
              }}
            >
              <View style={{ flexDirection: "row" }}>
                {friendDoers.slice(0, 4).map((f, i) => (
                  <View key={f.id} style={{ marginLeft: i ? -8 : 0 }}>
                    <Avatar
                      name={f.name}
                      color={f.color}
                      photo={f.photo}
                      size={28}
                      ring={C.bg}
                    />
                  </View>
                ))}
              </View>
              {together ? (
                <T size={13} style={{ flex: 1 }}>
                  Ai făcut-o cu{" "}
                  <T v="bold" size={13}>
                    {names}
                  </T>
                  {friendDoers.length > 2
                    ? ` și încă ${friendDoers.length - 2}`
                    : ""}
                </T>
              ) : (
                <T size={13} style={{ flex: 1 }}>
                  <T v="bold" size={13}>
                    {names}
                  </T>
                  {friendDoers.length > 2
                    ? ` și încă ${friendDoers.length - 2}`
                    : ""}{" "}
                  {friendDoers.length > 1
                    ? "au făcut-o deja"
                    : "a făcut-o deja"}
                </T>
              )}
            </View>
          )}

          <View style={{ marginTop: 20, gap: 8 }}>
            {quest.must_show ? (
              <Row
                icon={<ShieldCheck size={16} color={C.brand} />}
                title="AI-ul verifică"
              >
                {quest.must_show}
                {quest.verify_rules?.avoid?.length ? (
                  <T size={13} color={C.muted}>
                    {" "}
                    · fără {quest.verify_rules.avoid.join(", ")}
                  </T>
                ) : null}
              </Row>
            ) : null}
            {quest.target?.zone ? (
              <Row icon={<MapPin size={16} color={C.brand2} />} title="Unde">
                {quest.target.zone}
              </Row>
            ) : null}
            {quest.reward ? (
              <Row icon={<Gift size={16} color={C.wait} />} title="Premiu">
                {quest.reward}
                {prize ? (
                  <T size={12} color={prize.limited ? C.wait : C.muted}>
                    {"\n"}
                    {prize.line}
                  </T>
                ) : null}
              </Row>
            ) : null}
            {best ? (
              <Row
                icon={<Trophy size={16} color={C.wait} />}
                title={
                  best.winners === 1
                    ? "Marele premiu · cel mai bun clip"
                    : `Marele premiu · cele mai bune ${best.winners} clipuri`
                }
              >
                {best.prize}
                <T size={12} color={C.wait}>
                  {"\n"}
                  {best.line}
                  {prize ? "" : " Punctele le primești oricum."}
                </T>
              </Row>
            ) : null}
          </View>

          <View style={{ marginTop: 20 }}>
            <QuestTips questId={quest.id} initial={quest.tips} />
          </View>
        </View>

        {top.length > 0 && (
          <View style={{ marginTop: 24 }}>
            <View
              style={{
                marginBottom: 12,
                flexDirection: "row",
                alignItems: "flex-end",
                justifyContent: "space-between",
                paddingHorizontal: 20,
              }}
            >
              <T v="heavy" size={14}>
                Cum au făcut-o alții
              </T>
              <Tap
                href={{ pathname: "/quests/feed", params: { quest: quest.id } }}
              >
                <T v="caps" size={10} color={C.brand}>
                  Toate
                </T>
              </Tap>
            </View>
            <HList gap={10}>
              {top.map((c) => (
                <Tap
                  key={c.id}
                  href={{
                    pathname: "/quests/feed",
                    params: { quest: quest.id, clip: c.id },
                  }}
                  style={s.thumb}
                >
                  {c.poster && (
                    <Image
                      source={{ uri: c.poster }}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                    />
                  )}
                  {c.wonBy ? (
                    <View style={s.won}>
                      <Trophy size={10} color="#000" />
                      <T v="caps" size={8} color="#000">
                        Câștigă
                      </T>
                    </View>
                  ) : null}
                  <LinearGradient
                    colors={["transparent", "rgba(0,0,0,0.85)"]}
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: 0,
                      padding: 8,
                      paddingTop: 24,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Flame size={11} color={C.fire} />
                      <T v="bold" size={11}>
                        {c.fires}
                      </T>
                    </View>
                    <T
                      size={10}
                      color="rgba(255,255,255,0.7)"
                      numberOfLines={1}
                    >
                      {c.crew ? c.crew.name : c.participantName}
                    </T>
                  </LinearGradient>
                </Tap>
              ))}
            </HList>
          </View>
        )}

        {me && quest.crew_min > 1 && !crew && (
          <Tap
            href="/quests/crew"
            style={{ marginTop: 16, paddingHorizontal: 20 }}
          >
            <T
              size={12}
              color={C.muted}
              style={{ textAlign: "center", textDecorationLine: "underline" }}
            >
              N-ai gașcă în aplicație? Fă-o acum, ca punctele să ajungă la toți.
            </T>
          </Tap>
        )}

        <View
          style={{ height: CAPTURE_SPACE + (quest.crew_min > 1 ? 24 : 0) }}
        />
      </Screen>

      {me ? (
        <Capture
          key={quest.id}
          quest={{
            id: quest.id,
            title: quest.title,
            emoji: quest.emoji,
            cover: questCover(quest),
            points: quest.points,
            crew_min: quest.crew_min,
            must_show: quest.must_show,
          }}
          me={{ id: me.id, name: me.name, color: me.avatar_color }}
          crew={(crew?.members ?? [])
            .filter((m) => m.id !== me.id)
            .map((m) => ({ id: m.id, name: m.name, color: m.color }))}
          onDone={reload}
          again={
            done
              ? best && !best.picked.length
                ? `Ai luat cele ${quest.points} puncte. Un clip mai bun poate câștiga marele premiu.`
                : `Ai luat cele ${quest.points} puncte. Un clip nou intră în feed, fără puncte în plus.`
              : undefined
          }
        />
      ) : (
        <View style={[s.bar, { bottom: Math.max(insets.bottom, 12) + 80 }]}>
          <Btn
            title="Intră în joc ca să filmezi"
            href={{
              pathname: "/join",
              params: { next: `/quests/${quest.id}` },
            }}
            style={{ borderRadius: 20, paddingVertical: 16 }}
          />
        </View>
      )}
    </View>
  );
}

function Gone() {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 14,
        padding: 32,
        paddingTop: insets.top,
        backgroundColor: C.bg,
      }}
    >
      <T size={56}>🫥</T>
      <T v="display" size={36} style={{ textAlign: "center" }}>
        Misiunea nu mai există
      </T>
      <T color={C.muted} style={{ textAlign: "center" }}>
        A fost scoasă sau s-a încheiat. Alege alta din listă.
      </T>
      <Btn
        title="Înapoi la quests"
        onPress={() => router.navigate("/quests")}
        style={{ marginTop: 8 }}
      />
    </View>
  );
}

function Stat({
  value,
  label,
  accent,
  icon,
}: {
  value: string;
  label: string;
  accent?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <Card
      style={{
        flex: 1,
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        {icon}
        <T
          v="display"
          size={24}
          color={accent ? C.brand : C.text}
          style={{ lineHeight: 26 }}
        >
          {value}
        </T>
      </View>
      <T
        v="semibold"
        size={10}
        color={C.muted}
        numberOfLines={1}
        style={{ marginTop: 4 }}
      >
        {label}
      </T>
    </Card>
  );
}

function Row({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        borderRadius: 16,
        padding: 14,
      }}
    >
      <View style={{ marginTop: 2 }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <T v="caps" size={9} color={C.muted}>
          {title}
        </T>
        <T size={13} style={{ marginTop: 2, lineHeight: 18 }}>
          {children}
        </T>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  won: {
    position: "absolute",
    top: 6,
    left: 6,
    zIndex: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderRadius: 999,
    backgroundColor: C.wait,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  back: {
    position: "absolute",
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.material,
    borderWidth: 1,
    borderColor: C.edge2,
  },
  thumb: {
    width: 112,
    aspectRatio: 9 / 16,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: C.surface2,
  },
  bar: {
    position: "absolute",
    left: 20,
    right: 20,
    borderRadius: 28,
    padding: 10,
    backgroundColor: C.material,
    borderWidth: 1,
    borderColor: C.edge2,
  },
});
