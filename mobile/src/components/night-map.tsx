import { useEffect, useMemo, useState } from "react";
import { Animated, Easing, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Path, Pattern, Rect, Stop as SvgStop, Text as SvgText } from "react-native-svg";
import { concertsSeen, fmtTime, VENUE, type MapPoint, type Stop, type Zone } from "@/lib/venue";
import { C } from "@/theme";
import { ArtistChip } from "./artist-chip";
import { T } from "./ui";

// Colour of each kind of place (zone.kind in venue-zones.json), shared by every map in the app.
export const KIND_COLOR: Record<string, string> = {
  stage: "#e24cf8",
  sponsor: "#00d4ff",
  food: "#ffc94d",
  beach: "#ffb27a",
  camp: "#7c8c7c",
  gate: "#ffffff",
  vip: "#ffd60a",
  landmark: "#9aa59a",
};

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// A walk as an SVG path in map units, and its length (for the draw-in).
export function walkPath(points: { x: number; y: number }[]) {
  const d = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  let l = 0;
  for (let i = 1; i < points.length; i++) l += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return { d, len: Math.max(1, Math.ceil(l)) };
}

// The grounds themselves: sand, sea, walkways and every zone with its name, in map units.
// Zones listed in `faded` are drawn faint (the festival map uses it for layers that are off).
export function Grounds({ faded }: { faded?: ReadonlySet<string> }) {
  const { w, h } = VENUE.size;
  return (
    <>
      <Defs>
        <LinearGradient id="sea" x1="0" y1="0" x2="1" y2="0">
          <SvgStop offset="0" stopColor="#0a1f2a" />
          <SvgStop offset="1" stopColor="#06131b" />
        </LinearGradient>
        <Pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse">
          <Circle cx="1" cy="1" r="0.8" fill="#ffffff" fillOpacity={0.06} />
        </Pattern>
      </Defs>
      <Rect width={w} height={h} fill="url(#dots)" />
      {/* sand and sea, east side */}
      <Path d={`M300 0 C 312 120, 296 260, 312 380 S 300 ${h}, 306 ${h} L ${w} ${h} L ${w} 0 Z`} fill="#16140d" />
      <Path d={`M330 0 C 342 120, 326 260, 342 380 S 330 ${h}, 336 ${h} L ${w} ${h} L ${w} 0 Z`} fill="url(#sea)" />
      {[0, 1, 2].map((i) => (
        <Path key={i} d={`M${338 + i * 7} 20 q 6 40 0 80 t 0 80 t 0 80 t 0 80 t 0 80 t 0 80`} fill="none" stroke="#1d4153" strokeWidth={1} />
      ))}
      {/* walkways */}
      <Path
        d="M46 300 L112 330 L196 246 L150 130 L205 58 M196 246 L282 318 M150 130 L292 120 L318 34 M112 330 L96 462 M282 318 L292 120"
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.07}
        strokeWidth={6}
        strokeLinecap="round"
      />
      {VENUE.zones.map((z) => (
        <G key={z.id} opacity={faded?.has(z.id) ? 0.3 : 1}>
          <Circle
            cx={z.x}
            cy={z.y}
            r={z.r}
            fill={KIND_COLOR[z.kind]}
            fillOpacity={0.08}
            stroke={KIND_COLOR[z.kind]}
            strokeOpacity={0.33}
            strokeDasharray={z.kind === "stage" ? undefined : "3 4"}
          />
          <SvgText
            x={z.x}
            y={z.y + z.r + 12}
            textAnchor="middle"
            fontSize={10}
            fontWeight="800"
            letterSpacing={0.8}
            fill={KIND_COLOR[z.kind]}
            fillOpacity={0.8}
          >
            {z.name.toUpperCase()}
          </SvgText>
        </G>
      ))}
    </>
  );
}

// The grounds in a rounded frame. SVG `children` draw on top of the grounds, in map units;
// `overlay` sits over the frame for touchable things (pins, a clock), placed in % of the frame,
// which matches map units because the frame keeps the drawing's aspect ratio.
export function GroundsFrame({
  children,
  overlay,
  faded,
  label,
  style,
}: {
  children?: React.ReactNode;
  overlay?: React.ReactNode;
  faded?: ReadonlySet<string>;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { w, h } = VENUE.size;
  return (
    <View style={[s.map, { aspectRatio: w / h }, style]} accessibilityLabel={label}>
      <Svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%">
        <Grounds faded={faded} />
        {children}
      </Svg>
      {overlay}
    </View>
  );
}

// A walk: a soft glow under a neon line. It shows up to where `offset` says (len = nothing, 0 = all).
export function WalkLine({ d, len, offset }: { d: string; len: number; offset: Animated.WithAnimatedValue<number> }) {
  return (
    <>
      <AnimatedPath
        d={d}
        fill="none"
        stroke={C.brand}
        strokeOpacity={0.25}
        strokeWidth={8}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={[len, len]}
        strokeDashoffset={offset}
      />
      <AnimatedPath
        d={d}
        fill="none"
        stroke={C.brand}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={[len, len]}
        strokeDashoffset={offset}
      />
    </>
  );
}

// Numbered green dot on the place of the n-th stop; alternate sides so repeat visits don't overlap.
// Where each stop's number sits: side by side above the place, so two visits to the same stage
// don't cover each other.
export function badgeSpots(stops: { zone: Zone }[]) {
  const seen = new Map<string, number>();
  const total = new Map<string, number>();
  for (const s of stops) total.set(s.zone.id, (total.get(s.zone.id) ?? 0) + 1);
  return stops.map((s) => {
    const slot = seen.get(s.zone.id) ?? 0;
    seen.set(s.zone.id, slot + 1);
    const of = total.get(s.zone.id) ?? 1;
    return s.zone.x + (slot - (of - 1) / 2) * 20;
  });
}

export function StopBadge({ zone, n, x = zone.x }: { zone: Zone; n: number; x?: number }) {
  return (
    <G>
      <Circle cx={x} cy={zone.y - 6} r={9} fill={C.brand} />
      <SvgText x={x} y={zone.y - 2.5} textAnchor="middle" fontSize={10} fontWeight="900" fill="#000">
        {String(n)}
      </SvgText>
    </G>
  );
}

// The festival grounds with someone's walk drawn on top. The path draws itself once.
export function NightMap({ points, stops, style, animate = true }: { points: MapPoint[]; stops: Stop[]; style?: StyleProp<ViewStyle>; animate?: boolean }) {
  const { d, len } = useMemo(() => walkPath(points), [points]);
  const spots = useMemo(() => badgeSpots(stops), [stops]);
  const last = points[points.length - 1];

  const draw = useState(() => new Animated.Value(animate ? 0 : 1))[0];
  const pulse = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!animate) return;
    draw.setValue(0);
    const a = Animated.timing(draw, { toValue: 1, duration: 3200, delay: 200, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [animate, draw, d]);
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.ease), useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const offset = draw.interpolate({ inputRange: [0, 1], outputRange: [len, 0] });

  return (
    <GroundsFrame label="Harta nopții" style={style}>
      {d ? <WalkLine d={d} len={len} offset={offset} /> : null}
      {stops.map((st, i) => (
        <StopBadge key={`${st.zone.id}-${i}`} zone={st.zone} n={i + 1} x={spots[i]} />
      ))}
      {last ? (
        <G>
          <AnimatedCircle
            cx={last.x}
            cy={last.y}
            r={pulse.interpolate({ inputRange: [0, 1], outputRange: [6, 22] })}
            fill={C.brand}
            fillOpacity={pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] })}
          />
          <Circle cx={last.x} cy={last.y} r={4.5} fill="#fff" />
        </G>
      ) : null}
    </GroundsFrame>
  );
}

const mono = Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" });

export function StopList({ stops }: { stops: Stop[] }) {
  return (
    <View style={{ paddingLeft: 24 }}>
      <View style={s.rail} />
      {stops.map((st, i) => {
        const here = concertsSeen([st]);
        return (
          <View key={`${st.zone.id}-${i}`} style={{ marginTop: i ? 12 : 0 }}>
            <View style={s.num}>
              <T v="heavy" size={10} color="#000">
                {i + 1}
              </T>
            </View>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
              <T size={12} color={C.muted} style={{ fontFamily: mono }}>
                {fmtTime(st.from)}
              </T>
              <T v="semibold" size={14}>
                {st.zone.name}
              </T>
              <T size={11} color={C.muted}>
                {Math.round(st.minutes)} min
              </T>
            </View>
            {here.length > 0 && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                {here.map((c) => (
                  <ArtistChip key={c.artist} artist={c.artist} small />
                ))}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  map: { width: "100%", borderRadius: 24, overflow: "hidden", backgroundColor: "#060806" },
  rail: { position: "absolute", left: 9, top: 8, bottom: 8, width: StyleSheet.hairlineWidth, backgroundColor: "rgba(255,255,255,0.15)" },
  num: {
    position: "absolute",
    left: -24,
    top: 2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: C.brand,
    alignItems: "center",
    justifyContent: "center",
  },
});
