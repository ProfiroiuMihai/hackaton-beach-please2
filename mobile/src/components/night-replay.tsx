import { useFocusEffect } from "expo-router";
import { Footprints, Pause, Play, RotateCcw } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, useAnimatedValue, View } from "react-native";
import { Circle, G } from "react-native-svg";
import { km1 } from "@/lib/format";
import { atLocal, concertsSeen, distanceKm, fmtTime, project, stops, tzParts, type TrailPoint } from "@/lib/venue";
import { C } from "@/theme";
import { badgeSpots, GroundsFrame, StopBadge, StopList, WalkLine, walkPath } from "./night-map";
import { Stat } from "./stat";
import { Card, T } from "./ui";

// The whole night plays in this long.
const DURATION = 9000;

const AnimatedG = Animated.createAnimatedComponent(G);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Index of the last entry <= x in an ascending list, or -1.
function lastAtOrBefore(list: number[], x: number) {
  let lo = 0;
  let hi = list.length - 1;
  let best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] <= x) {
      best = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return best;
}

// ys at x, read on the straight line between the two entries of xs around it.
function lerpAt(xs: number[], ys: number[], x: number) {
  const i = lastAtOrBefore(xs, x);
  if (i < 0) return ys[0];
  if (i >= xs.length - 1) return ys[ys.length - 1];
  return ys[i] + ((x - xs[i]) / (xs[i + 1] - xs[i])) * (ys[i + 1] - ys[i]);
}

// When a set starts, on the night a stop belongs to. Same rule as concertsSeen in lib/venue:
// a night runs 18:00 to 04:00, so sets before noon are after midnight.
function setStart(time: string, stopFrom: string) {
  const [h, m] = time.split(":").map(Number);
  const night = tzParts(new Date(+new Date(stopFrom) - 6 * 3600_000));
  return +atLocal(night.y, night.m, night.d + (h < 12 ? 1 : 0), h, m);
}

const clockAt = (ms: number) => fmtTime(new Date(ms).toISOString());

// Everything the replay needs, worked out once per trail.
function buildReplay(trail: TrailPoint[]) {
  const sorted = [...trail].sort((a, b) => +new Date(a.at) - +new Date(b.at));
  const points = project(sorted);
  const st = stops(points);
  const times = points.map((p) => +new Date(p.at));
  const { d, len } = walkPath(points);

  // Playback pace. Time drives it, so the dot lingers where you stayed; gaps count at most 20 min
  // (phone off, asleep), and each step adds a little for distance, so walks between places read
  // as movement instead of a jump.
  const pace = [0];
  const drawn = [0]; // map units walked by each point, for the path drawing behind the dot
  const walked = [0]; // km walked by each point, for the counter
  for (let i = 1; i < points.length; i++) {
    const step = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    const minutes = Math.min(20, Math.max(0.5, (times[i] - times[i - 1]) / 60000));
    pace.push(pace[i - 1] + minutes + step * 0.15);
    drawn.push(drawn[i - 1] + step);
    walked.push(walked[i - 1] + distanceKm([sorted[i - 1], sorted[i]]));
  }
  // Playback position (0..1) of each point.
  const at = pace.map((v) => v / pace[pace.length - 1]);
  const pAt = (ms: number) => lerpAt(times, at, ms);

  // What the caption says, and from when: the place on arrival, the artist when a set starts
  // there, and where you head next when you leave.
  const events: { ms: number; text: string; n?: number }[] = [];
  const concertMs: number[] = [];
  const counted = new Set<string>();
  st.forEach((s, i) => {
    const from = +new Date(s.from);
    const sets = concertsSeen([s]).map((c) => {
      const start = setStart(c.time, s.from);
      return { artist: c.artist, ms: Math.max(from, start), when: start > from ? c.time : fmtTime(s.from) };
    });
    // Coming in for a set that starts within 10 min: the set's caption is enough.
    if (!sets.length || sets[0].ms > from + 10 * 60000) events.push({ ms: from, text: `${fmtTime(s.from)} · ${s.zone.name}`, n: i + 1 });
    for (const c of sets) {
      events.push({ ms: c.ms, text: `${c.when} · ${s.zone.name} · ${c.artist}`, n: i + 1 });
      if (!counted.has(c.artist)) concertMs.push(c.ms);
      counted.add(c.artist);
    }
    const next = st[i + 1];
    if (next) events.push({ ms: +new Date(s.to), text: `Pe drum spre ${next.zone.name}` });
  });
  events.sort((a, b) => a.ms - b.ms);
  const captions = events.map((e) => ({ ...e, p: pAt(e.ms) }));

  return {
    points,
    st,
    spots: badgeSpots(st),
    d,
    len,
    at,
    drawn,
    captions,
    captionP: captions.map((c) => c.p),
    stopP: st.map((s) => pAt(+new Date(s.from))),
    concertP: concertMs.map(pAt).sort((a, b) => a - b),
    timeAt: (v: number) => lerpAt(at, times, v),
    kmAt: (v: number) => lerpAt(at, walked, v),
  };
}

type Replay = ReturnType<typeof buildReplay>;

// Follows the playback from JS and re-renders only when what `read` returns changes, so the
// clock and counters tick without redrawing the map.
function useFollow<V extends string | number>(progress: Animated.Value, read: (v: number) => V): V {
  const [out, setOut] = useState(() => read(0));
  useEffect(() => {
    const id = progress.addListener(({ value }) => setOut(read(value)));
    return () => progress.removeListener(id);
  }, [progress, read]);
  return out;
}

// Last night, played back: a dot walks the trail over ~9 s and draws the path behind it, with the
// festival clock, a caption per stop and live counters. Mount it with a key per trail: the trail
// is read once.
export function NightReplay({ trail }: { trail: TrailPoint[] }) {
  const [model] = useState(() => buildReplay(trail));
  const progress = useAnimatedValue(0);
  const [playing, setPlaying] = useState(true);
  const [run, setRun] = useState(0); // bumped by "Din nou", to restart even while playing
  const at = useRef(0); // where the playback is, to resume after a pause

  useEffect(() => {
    const id = progress.addListener(({ value }) => {
      at.current = value;
    });
    return () => progress.removeListener(id);
  }, [progress]);

  useEffect(() => {
    if (!playing) return;
    const from = at.current >= 1 ? 0 : at.current;
    progress.setValue(from);
    const a = Animated.timing(progress, {
      toValue: 1,
      duration: DURATION * (1 - from),
      delay: from === 0 ? 400 : 0,
      easing: Easing.linear,
      useNativeDriver: false, // drives SVG props
    });
    a.start(({ finished }) => {
      if (finished) setPlaying(false);
    });
    return () => a.stop();
  }, [playing, run, progress]);

  // Leaving the tab pauses; coming back, it waits for play.
  useFocusEffect(useCallback(() => () => setPlaying(false), []));

  const replay = () => {
    at.current = 0;
    progress.setValue(0);
    setPlaying(true);
    setRun((r) => r + 1);
  };

  const anim = useMemo(() => {
    const along = (ys: number[]) => progress.interpolate({ inputRange: model.at, outputRange: ys, extrapolate: "clamp" });
    return {
      cx: along(model.points.map((p) => p.x)),
      cy: along(model.points.map((p) => p.y)),
      offset: along(model.drawn.map((l) => model.len - l)),
      bar: progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
      // Each stop's number pops in as the dot gets there.
      badges: model.stopP.map((p) => progress.interpolate({ inputRange: [p - 0.004, p], outputRange: [0, 1], extrapolate: "clamp" })),
    };
  }, [progress, model]);

  return (
    <View>
      <GroundsFrame
        label="Noaptea ta pe hartă"
        overlay={
          <View pointerEvents="none" style={s.clock}>
            <T v="caps" size={8} color={C.muted}>
              Ora festivalului
            </T>
            <FestivalClock progress={progress} model={model} />
          </View>
        }
      >
        <WalkLine d={model.d} len={model.len} offset={anim.offset} />
        {model.st.map((st, i) => (
          <AnimatedG key={`${st.zone.id}-${i}`} opacity={anim.badges[i]}>
            <StopBadge zone={st.zone} n={i + 1} x={model.spots[i]} />
          </AnimatedG>
        ))}
        <AnimatedCircle cx={anim.cx} cy={anim.cy} r={12} fill={C.brand} fillOpacity={0.3} />
        <AnimatedCircle cx={anim.cx} cy={anim.cy} r={5} fill="#fff" stroke={C.brand} strokeWidth={2} />
      </GroundsFrame>

      <Caption progress={progress} model={model} />

      <View style={s.controls}>
        <Pressable
          onPress={() => setPlaying((p) => !p)}
          accessibilityRole="button"
          accessibilityLabel={playing ? "Pauză" : "Pornește"}
          style={({ pressed }) => [s.play, pressed && { opacity: 0.8 }]}
        >
          {playing ? <Pause size={20} color="#000" fill="#000" /> : <Play size={20} color="#000" fill="#000" />}
        </Pressable>
        <View style={s.track}>
          <Animated.View style={[s.fill, { width: anim.bar }]} />
        </View>
        <Pressable onPress={replay} accessibilityRole="button" accessibilityLabel="Din nou" style={({ pressed }) => [s.again, pressed && { opacity: 0.8 }]}>
          <RotateCcw size={18} color={C.text} />
        </Pressable>
      </View>

      <LiveStats progress={progress} model={model} />

      {model.st.length > 0 ? (
        <>
          <T v="heavy" size={14} style={{ marginTop: 24, marginBottom: 12 }}>
            Pe unde ai fost
          </T>
          <Card style={{ padding: 16 }}>
            <StopList stops={model.st} />
          </Card>
        </>
      ) : null}
    </View>
  );
}

function FestivalClock({ progress, model }: { progress: Animated.Value; model: Replay }) {
  const time = useFollow(progress, (v) => clockAt(model.timeAt(v)));
  return (
    <T v="display" size={30}>
      {time}
    </T>
  );
}

function Caption({ progress, model }: { progress: Animated.Value; model: Replay }) {
  const i = useFollow(progress, (v) => lastAtOrBefore(model.captionP, v));
  const c = model.captions[i];
  return (
    <View style={s.caption}>
      {c?.n ? (
        <View style={s.num}>
          <T v="heavy" size={11} color="#000">
            {c.n}
          </T>
        </View>
      ) : (
        <Footprints size={18} color={C.brand} />
      )}
      {/* Keyed by caption, so each new line fades in. */}
      <FadeIn key={i}>
        <T v="bold" size={15} numberOfLines={2}>
          {c ? c.text : `${clockAt(model.timeAt(0))} · Începe noaptea`}
        </T>
      </FadeIn>
    </View>
  );
}

function LiveStats({ progress, model }: { progress: Animated.Value; model: Replay }) {
  const km = useFollow(progress, (v) => km1(model.kmAt(v)));
  const reached = useFollow(progress, (v) => model.stopP.filter((p) => p <= v).length);
  const heard = useFollow(progress, (v) => model.concertP.filter((p) => p <= v).length);
  return (
    <View style={s.grid}>
      <Stat v={`${km} km`} l="pe jos" accent />
      <Stat v={reached} l={reached === 1 ? "oprire" : "opriri"} />
      <Stat v={heard} l={heard === 1 ? "concert" : "concerte"} />
    </View>
  );
}

function FadeIn({ children }: { children: React.ReactNode }) {
  const a = useAnimatedValue(0);
  useEffect(() => {
    const t = Animated.timing(a, { toValue: 1, duration: 260, useNativeDriver: true });
    t.start();
    return () => t.stop();
  }, [a]);
  return (
    <Animated.View style={{ flex: 1, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  clock: {
    position: "absolute",
    left: 12,
    top: 12,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.edge2,
  },
  caption: {
    marginTop: 12,
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: C.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.12)",
  },
  num: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  controls: { marginTop: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  play: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  again: { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center" },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.1)" },
  fill: { height: "100%", backgroundColor: C.brand },
  grid: { marginTop: 12, flexDirection: "row", gap: 8 },
});
