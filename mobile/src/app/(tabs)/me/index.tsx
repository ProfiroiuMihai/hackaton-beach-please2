import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Camera, CheckCircle2, ChevronRight, Clapperboard, ExternalLink, Eye, Flame, Hourglass, LogOut, ShieldCheck, XCircle } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { ArtistChip } from "@/components/artist-chip";
import { NightMap, StopList } from "@/components/night-map";
import { Stat } from "@/components/stat";
import { ChipsEditor, ClipControls, KeepSeenArtists, PhoneQueue, StatusPicker, StopTracking, TrackingCard } from "@/components/profile-controls";
import { Avatar, Btn, Card, ErrorView, Loading, Screen, T, Tap } from "@/components/ui";
import { media, useApi } from "@/lib/api";
import { artists as allArtists, clipCover, lineup, rewardPhoto } from "@/lib/festival";
import { compact, km1 } from "@/lib/format";
import { useSession } from "@/lib/session";
import { pickAndUploadPhoto } from "@/lib/upload";
import type { CrewRow, Participant, Person, Reward, Stats } from "@/lib/types";
import { concertsSeen, distanceKm, project, stops, type TrailPoint } from "@/lib/venue";
import { C, SUNSET } from "@/theme";

type Data = { me: Participant | null; photo?: string | null; stats: Stats; rewards: Reward[]; crew: CrewRow | null; friends: Person[]; trail: TrailPoint[] };

const badge = {
  approved: { Icon: CheckCircle2, text: "Acceptat", color: C.ok },
  pending: { Icon: Hourglass, text: "În verificare", color: C.wait },
  rejected: { Icon: XCircle, text: "Respins", color: C.bad },
} as const;

const mono = Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" });

export default function MeScreen() {
  const session = useSession();
  const { data, error, loading, reload } = useApi<Data>(session.me ? "profile" : null);
  const [uploading, setUploading] = useState(false);
  const changePhoto = async () => {
    setUploading(true);
    try {
      if (await pickAndUploadPhoto("person")) await reload();
    } catch {
    } finally {
      setUploading(false);
    }
  };

  const view = useMemo(() => {
    if (!data?.me) return null;
    const { stats, rewards, trail } = data;
    const total = stats.confirmed + stats.provisional;
    const mapped = project(trail);
    const st = stops(mapped);
    return {
      total,
      next: rewards.find((r) => r.cost_points > total),
      mapped,
      st,
      seen: concertsSeen(st),
      km: distanceKm(trail),
      own: stats.clips.filter((c) => c.participantId === data.me!.id),
      tagged: stats.clips.filter((c) => c.participantId !== data.me!.id),
    };
  }, [data]);

  if (!session.me)
    return (
      <View style={s.signedOut}>
        <T v="display" size={48}>
          Profil
        </T>
        <T size={14} color={C.muted} style={{ textAlign: "center" }}>
          Intră în Quests ca să strângi puncte, să-ți faci gașca și să primești filmul nopții tale.
        </T>
        <Btn title="Intră în joc" href="/join?next=/me" style={{ paddingHorizontal: 24 }} />
      </View>
    );
  if (!data && loading) return <Loading />;
  if (!data || !view) return <ErrorView error={error ?? new Error("Nu am găsit profilul")} onRetry={reload} />;

  const me = data.me!;
  const { stats, crew, friends } = data;
  const { total, next, mapped, st, seen, km, own, tagged } = view;
  const artists = allArtists.map((a) => a.name);
  // "cu Sara și Mihnea" for the people in a clip besides me.
  const nameOf = new Map([...(crew?.members ?? []), ...friends].map((p) => [p.id, p.name]));
  const withWhom = (people: string[]) => {
    const others = people.filter((id) => id !== me.id);
    const names = others.map((id) => nameOf.get(id)).filter(Boolean);
    return names.length === others.length && names.length <= 2 ? `cu ${names.join(" și ")}` : `cu încă ${others.length}`;
  };

  const logout = async () => {
    await session.signOut();
    router.replace("/");
  };

  return (
    <Screen onRefresh={reload} refreshing={loading} style={{ paddingHorizontal: 20 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 16 }}>
        <Pressable onPress={changePhoto} disabled={uploading} accessibilityLabel="Schimbă poza de profil" style={{ opacity: uploading ? 0.5 : 1 }}>
          <Avatar name={me.name} color={me.avatar_color} photo={data.photo} size={80} />
          <View style={s.camera}>
            <Camera size={13} color="#000" />
          </View>
        </Pressable>
        <View style={{ flex: 1, minWidth: 0, paddingTop: 4 }}>
          <T v="display" size={36}>
            {me.name}
          </T>
          <View style={{ marginTop: 6, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
            <T size={12} color={C.muted}>
              {me.age} ani
            </T>
            {crew && (
              <Tap href={{ pathname: "/g/[code]", params: { code: crew.code } }} style={s.crewTag}>
                <T v="semibold" size={12}>
                  {crew.name} →
                </T>
              </Tap>
            )}
            <T size={12} color={C.muted} style={{ fontFamily: mono }}>
              #{me.code}
            </T>
          </View>
        </View>
        <Pressable onPress={logout} style={s.logout} accessibilityLabel="Ieși din cont">
          <LogOut size={16} color={C.muted} />
        </Pressable>
      </View>

      <View style={{ marginTop: 16 }}>
        <T v="caps" size={10} color={C.muted} style={{ marginBottom: 6 }}>
          Status
        </T>
        <StatusPicker value={me.status} onChange={reload} />
      </View>

      <View style={[s.grid, { marginTop: 20 }]}>
        <Stat v={total} l="puncte" accent />
        <Stat v={compact(stats.views ?? 0)} l="vizualizări" />
        <Stat v={stats.fires} l="🔥 primite" />
        <Stat v={friends.length} l="prieteni" />
      </View>
      {stats.provisional > 0 && (
        <T size={11} color={C.muted} style={{ marginTop: 8 }}>
          {stats.provisional} puncte se confirmă în câteva secunde, după verificarea automată.
        </T>
      )}
      {next && (
        <Card style={{ marginTop: 12, padding: 12, borderRadius: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            {rewardPhoto(next) ? <Image source={{ uri: media(rewardPhoto(next)) }} style={{ width: 36, height: 36, borderRadius: 10 }} contentFit="cover" /> : null}
            <T size={12} color={C.muted} numberOfLines={1} style={{ flex: 1 }}>
              Următorul premiu: {rewardPhoto(next) ? "" : `${next.emoji} `}
              <T v="bold" size={12}>
                {next.title}
              </T>
            </T>
            <T v="bold" size={12} color={C.brand}>
              încă {next.cost_points - total} pct
            </T>
          </View>
          <View style={s.track}>
            <View style={[s.fill, { width: `${Math.min(100, (total / next.cost_points) * 100)}%` }]} />
          </View>
        </Card>
      )}

      <Tap href={`/u/${me.code}`} style={s.seeAs}>
        <ExternalLink size={12} color={C.muted} />
        <T v="semibold" size={12} color={C.muted}>
          Vezi cum te văd ceilalți
        </T>
      </Tap>

      <Tap href="/me/film" style={{ marginTop: 12 }}>
        <LinearGradient colors={SUNSET} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={s.film}>
          <Clapperboard size={30} color="#fff" />
          <View style={{ flex: 1 }}>
            <T v="display" size={24}>
              Filmul nopții tale
            </T>
            <T size={12} color="rgba(255,255,255,0.85)" style={{ marginTop: 4 }}>
              Traseul, concertele și clipurile tale, montate de AI
            </T>
          </View>
          <ChevronRight size={22} color="#fff" />
        </LinearGradient>
      </Tap>

      <View style={{ marginTop: 28 }}>
        <View style={{ marginBottom: 12, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
          <T v="heavy" size={14}>
            Noaptea trecută
          </T>
          {me.tracking && <StopTracking onChange={reload} />}
        </View>
        {mapped.length > 1 ? (
          <>
            <NightMap points={mapped} stops={st} />
            <View style={[s.grid, { marginTop: 12 }]}>
              <Stat v={`${km1(km)} km`} l="pe jos" />
              <Stat v={st.length} l="locuri" />
              <Stat v={seen.length} l="concerte" />
            </View>
            {seen.length > 0 && (
              <View style={{ marginTop: 12, flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {seen.map((c) => (
                  <ArtistChip key={c.artist} artist={c.artist} />
                ))}
              </View>
            )}
            <KeepSeenArtists seen={seen.map((c) => c.artist)} fav={me.fav_artists} onChange={reload} />
            <Card style={{ marginTop: 12, padding: 16 }}>
              <StopList stops={st} />
            </Card>
          </>
        ) : (
          <Card style={{ padding: 20 }}>
            <T size={14} color={C.muted} style={{ lineHeight: 20 }}>
              Pornește harta și desenăm pe unde mergi diseară: scene, standuri, plajă. Dimineață ai traseul și concertele la care ai fost.
            </T>
          </Card>
        )}
        <View style={{ marginTop: 12 }}>
          <TrackingCard tracking={me.tracking} hasTrail={mapped.length > 1} onChange={reload} />
        </View>
      </View>

      <View style={{ marginTop: 28, gap: 16 }}>
        <Card style={{ padding: 16 }}>
          <T v="caps" size={10} color={C.muted} style={{ marginBottom: 8 }}>
            Merg la
          </T>
          <ChipsEditor
            field="going"
            value={me.going}
            options={lineup.map((l) => ({ id: l.artist, sub: `${l.time} · ${l.stage}` }))}
            empty="Alege concertele la care mergi"
            title="La ce concerte mergi?"
            sub
            onChange={reload}
          />
        </Card>
        <Card style={{ padding: 16 }}>
          <T v="caps" size={10} color={C.muted} style={{ marginBottom: 8 }}>
            Artiști preferați
          </T>
          <ChipsEditor
            field="fav_artists"
            value={me.fav_artists}
            options={artists.map((a) => ({ id: a }))}
            empty="Pe cine asculți?"
            title="Pe cine asculți?"
            onChange={reload}
          />
        </Card>
      </View>

      <View style={{ marginTop: 28 }}>
        <T v="heavy" size={14} style={{ marginBottom: 12 }}>
          Pe telefon
        </T>
        <PhoneQueue />
      </View>

      <View style={{ marginTop: 28 }}>
        <T v="heavy" size={14} style={{ marginBottom: 4 }}>
          Clipurile mele
        </T>
        <View style={{ marginBottom: 12, flexDirection: "row", gap: 6 }}>
          <ShieldCheck size={13} color={C.muted} style={{ marginTop: 1 }} />
          <T size={11} color={C.muted} style={{ flex: 1, lineHeight: 15 }}>
            Toate apar în feed și pot fi folosite de festival și parteneri. Le ascunzi din feed, le pui pe profil sau le ștergi de peste tot.
          </T>
        </View>
        {own.length === 0 && (
          <Tap href="/quests">
            <Card style={{ padding: 20, alignItems: "center" }}>
              <T size={14} color={C.muted}>
                Niciun clip urcat încă. Alege o misiune →
              </T>
            </Card>
          </Tap>
        )}
        <View style={{ gap: 12 }}>
          {own.map((c) => {
            const b = badge[c.status];
            return (
              <Card key={c.id} style={{ flexDirection: "row", gap: 12, padding: 12 }}>
                <Tap href={c.inFeed && c.status !== "rejected" ? `/quests/feed?clip=${c.id}` : `/quests/${c.questId}`}>
                  {c.poster ? (
                    <Image source={{ uri: c.poster }} style={s.thumb} contentFit="cover" />
                  ) : (
                    <Image source={{ uri: media(clipCover(c)) }} style={s.thumb} contentFit="cover" />
                  )}
                </Tap>
                <View style={{ flex: 1, minWidth: 0, paddingVertical: 2 }}>
                  <T v="bold" size={14} numberOfLines={1}>
                    {c.questTitle}
                  </T>
                  <View style={{ marginTop: 4, flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <b.Icon size={13} color={b.color} />
                    <T v="semibold" size={12} color={b.color}>
                      {b.text}
                    </T>
                    {c.status !== "rejected" && (
                      <T v="semibold" size={12} color={C.brand} style={{ marginLeft: 4 }}>
                        +{c.points}
                      </T>
                    )}
                    {c.people.length > 1 && (
                      <T v="semibold" size={12} color={C.muted} numberOfLines={1} style={{ marginLeft: 4, flexShrink: 1 }}>
                        {withWhom(c.people)}
                      </T>
                    )}
                    <View style={{ marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 2 }}>
                      {c.inFeed && c.status !== "rejected" ? (
                        <>
                          <Eye size={11} color={C.muted} />
                          <T v="semibold" size={12} color={C.muted} style={{ marginRight: 6 }}>
                            {compact(c.views)}
                          </T>
                        </>
                      ) : null}
                      <Flame size={11} color={C.fire} />
                      <T v="semibold" size={12} color={C.muted}>
                        {c.fires}
                      </T>
                    </View>
                  </View>
                  {c.status === "rejected" && (
                    <>
                      {c.reason ? (
                        <T size={12} color={C.muted} style={{ marginTop: 4 }}>
                          {c.reason}
                        </T>
                      ) : null}
                      <Tap href={`/quests/${c.questId}`} style={s.redo}>
                        <T v="bold" size={11}>
                          Refă clipul
                        </T>
                        <ChevronRight size={12} color="#fff" />
                      </Tap>
                    </>
                  )}
                  {c.wonBy ? (
                    <T v="bold" size={12} color={C.wait} style={{ marginTop: 4 }}>
                      🏆 Ales de {c.wonBy} pentru marele premiu
                    </T>
                  ) : null}
                  {c.status !== "rejected" && (c.summary || c.precheck?.tip) ? (
                    <T size={12} color={C.muted} numberOfLines={2} style={{ marginTop: 4 }}>
                      {c.summary ?? c.precheck?.tip}
                    </T>
                  ) : null}
                  <ClipControls id={c.id} inFeed={c.inFeed} onProfile={c.onProfile} onChange={reload} />
                </View>
              </Card>
            );
          })}
        </View>
        {tagged.length > 0 && (
          <>
            <T v="caps" size={10} color={C.muted} style={{ marginTop: 20, marginBottom: 8 }}>
              Apari în clipurile gaștii
            </T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {tagged.map((c) => (
                <Tap key={c.id} href={`/quests/feed?clip=${c.id}`} style={s.tagged}>
                  {c.poster ? <Image source={{ uri: c.poster }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
                  <T v="bold" size={10} style={{ position: "absolute", bottom: 4, left: 4 }}>
                    {c.participantName}
                  </T>
                </Tap>
              ))}
            </View>
          </>
        )}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  camera: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: C.brand,
    borderWidth: 2,
    borderColor: C.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  signedOut: { flex: 1, minHeight: 500, alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 24, backgroundColor: C.bg },
  crewTag: { borderRadius: 999, backgroundColor: "rgba(255,255,255,0.1)", paddingHorizontal: 8, paddingVertical: 2 },
  logout: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.07)", alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", gap: 8 },
  track: { marginTop: 8, height: 6, borderRadius: 999, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.1)" },
  fill: { height: "100%", borderRadius: 999, backgroundColor: C.brand },
  seeAs: { marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 8 },
  film: { flexDirection: "row", alignItems: "center", gap: 16, borderRadius: 24, padding: 20 },
  thumb: { width: 72, height: 112, borderRadius: 12, backgroundColor: "#000" },
  redo: {
    marginTop: 6,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  tagged: { width: "23%", aspectRatio: 9 / 16, borderRadius: 12, overflow: "hidden", backgroundColor: C.surface2 },
});
