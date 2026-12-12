import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type ScrollViewInstance,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C, F, TAB_SPACE } from "@/theme";

// ---------- Text ----------
// display: condensed poster headline (Anton, caps) · heavy: wide black caps · caps: small spaced caps.
type Variant = "display" | "heavy" | "caps" | "body" | "semibold" | "bold" | "extrabold";

const family: Record<Variant, string> = {
  display: F.display,
  heavy: F.black,
  caps: F.extrabold,
  body: F.body,
  semibold: F.semibold,
  bold: F.bold,
  extrabold: F.extrabold,
};

export function T({
  v = "body",
  size = 14,
  color = C.text,
  style,
  children,
  ...rest
}: TextProps & { v?: Variant; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const upper = v === "display" || v === "heavy" || v === "caps";
  const extra: TextStyle =
    v === "display"
      ? { lineHeight: Math.round(size * 1.05), letterSpacing: size * 0.005 }
      : v === "caps"
        ? { letterSpacing: size * 0.12 }
        : v === "heavy"
          ? { letterSpacing: size * 0.01 }
          : {};
  const flat = StyleSheet.flatten([extra, style]) ?? {};
  const fix = v === "display" && Platform.OS === "ios" ? iosDisplayFix(size, flat) : null;
  return (
    <Text {...rest} style={[{ fontFamily: family[v], fontSize: size, color, textTransform: upper ? "uppercase" : "none" }, extra, style, fix]}>
      {children}
    </Text>
  );
}

// Anton's vertical metrics, as fractions of the font size (from the font file).
const ANTON = { ascent: 2409 / 2048, descent: 674 / 2048, tallest: 2876 / 2048 };

// With a line height tighter than the font's own, the web splits the shortfall above and below
// the text, but iOS takes all of it from the top and clips there: Anton's caps lose their tops
// and Romanian accents (Ă, Î, Â) disappear. Move the glyphs down to where the web draws them and
// give them room above and below, with negative margins so the layout stays the same.
function iosDisplayFix(size: number, style: TextStyle): TextStyle | null {
  const num = (...vals: unknown[]) => {
    for (const x of vals) if (x !== undefined) return typeof x === "number" ? x : NaN;
    return 0;
  };
  const line = (style.lineHeight ?? size * 1.05) / size;
  const shift = Math.max(0, (ANTON.ascent + ANTON.descent) / 2 - line / 2) * size;
  // A filled label would visibly grow with the extra padding, so leave those alone.
  if (!shift || style.backgroundColor || style.borderWidth) return null;
  const room = Math.max(0, ANTON.tallest - ANTON.ascent / 2 + ANTON.descent / 2 - line / 2) * size;
  const marginTop = num(style.marginTop, style.marginVertical, style.margin);
  const marginBottom = num(style.marginBottom, style.marginVertical, style.margin);
  const paddingTop = num(style.paddingTop, style.paddingVertical, style.padding);
  const paddingBottom = num(style.paddingBottom, style.paddingVertical, style.padding);
  if ([marginTop, marginBottom, paddingTop, paddingBottom].some(Number.isNaN)) return null;
  return {
    paddingTop: paddingTop + shift + room,
    paddingBottom: paddingBottom + shift,
    marginTop: marginTop - room,
    marginBottom: marginBottom - 2 * shift,
  };
}

// ---------- Surfaces ----------

export function Card({ style, children }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  return <View style={[s.card, style]}>{children}</View>;
}

// Dark gradient laid over photos so text stays readable.
export function Fade({
  colors = ["transparent", "rgba(0,0,0,0.3)", "#000"],
  start,
  end,
  style,
}: {
  colors?: readonly [string, string, ...string[]];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  style?: StyleProp<ViewStyle>;
}) {
  return <LinearGradient pointerEvents="none" colors={colors} start={start} end={end} style={[StyleSheet.absoluteFill, style]} />;
}

export function Pill({ bg, color = "#000", children, style }: { bg: string; color?: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4, flexDirection: "row", alignItems: "center", gap: 4 }, style]}>
      {typeof children === "string" ? (
        <T v="caps" size={9} color={color}>
          {children}
        </T>
      ) : (
        children
      )}
    </View>
  );
}

// A person's photo when they added one, else their initial on their colour.
export function Avatar({ name, color, size = 28, ring, photo }: { name: string; color: string; size?: number; ring?: string; photo?: string | null }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        borderWidth: ring ? 2 : 0,
        borderColor: ring,
      }}
    >
      {photo ? (
        <Image source={{ uri: photo }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={150} />
      ) : (
        <T v={size > 50 ? "display" : "extrabold"} size={size > 50 ? size * 0.45 : size * 0.4} color="#000">
          {name[0]?.toUpperCase()}
        </T>
      )}
    </View>
  );
}

// ---------- Buttons ----------

type BtnProps = {
  title?: string;
  icon?: React.ReactNode;
  kind?: "primary" | "quiet" | "glass" | "ghost";
  href?: Href;
  onPress?: PressableProps["onPress"];
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textColor?: string;
  size?: number;
  children?: React.ReactNode;
};

export function Btn({ title, icon, kind = "primary", href, onPress, loading, disabled, style, textColor, size = 15, children }: BtnProps) {
  const color = textColor ?? (kind === "primary" ? "#000" : kind === "quiet" ? C.brand : C.text);
  // Opens the screen from onPress: wrapping a Pressable in <Link asChild> drops its style function.
  return (
    <Pressable
      onPress={href ? () => router.push(href) : onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [s.btn, kindStyle[kind], (pressed || disabled) && { opacity: disabled ? 0.5 : 0.8 }, style]}
    >
      {loading ? <ActivityIndicator color={color} /> : icon}
      {title ? (
        <T v="extrabold" size={size} color={color}>
          {title}
        </T>
      ) : null}
      {children}
    </Pressable>
  );
}

// A whole row or card that opens a screen.
export function Tap({ href, onPress, style, children }: { href?: Href; onPress?: () => void; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={href ? () => router.push(href) : onPress}
      style={({ pressed }) => [style, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}
    >
      {children}
    </Pressable>
  );
}

// ---------- Layout ----------

// Scrolling page under the floating tab bar, with pull-to-refresh.
export function Screen({
  children,
  onRefresh,
  refreshing = false,
  top = true,
  style,
  scrollRef,
}: {
  children: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  top?: boolean;
  style?: StyleProp<ViewStyle>;
  scrollRef?: React.Ref<ScrollViewInstance>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={[{ paddingTop: top ? Math.max(insets.top, 16) + 8 : 0, paddingBottom: TAB_SPACE + insets.bottom }, style]}
      showsVerticalScrollIndicator={false}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.brand} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

export function HList({ children, gap = 12, style }: { children: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[{ paddingHorizontal: 20, gap }, style]}>
      {children}
    </ScrollView>
  );
}

export function SectionTitle({ children, href, more = "Toate" }: { children: React.ReactNode; href?: Href; more?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 12 }}>
      <T v="heavy" size={22}>
        {children}
      </T>
      {href && (
        <Link href={href}>
          <T v="caps" size={10} color={C.brand}>
            {more} →
          </T>
        </Link>
      )}
    </View>
  );
}

// ---------- States ----------

export function Loading({ label }: { label?: string }) {
  return (
    <View style={{ flex: 1, minHeight: 320, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: C.bg }}>
      <ActivityIndicator color={C.brand} size="large" />
      {label ? <T color={C.muted}>{label}</T> : null}
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <View style={{ flex: 1, minHeight: 320, alignItems: "center", justifyContent: "center", gap: 14, padding: 32, backgroundColor: C.bg }}>
      <T v="display" size={36}>
        Hopa
      </T>
      <T color={C.muted} style={{ textAlign: "center" }}>
        {error.message === "Network request failed" ? "Nu ajungem la server. Verifică semnalul." : error.message}
      </T>
      {onRetry && <Btn kind="quiet" title="Încearcă din nou" onPress={onRetry} />}
    </View>
  );
}

// Grey bar that pulses while the AI writes.
export function Shimmer({ width = "100%", height = 16, style }: { width?: ViewStyle["width"]; height?: number; style?: StyleProp<ViewStyle> }) {
  const a = useState(() => new Animated.Value(0.4))[0];
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(a, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [a]);
  return <Animated.View style={[{ width, height, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.08)", opacity: a }, style]} />;
}

// Green dot that breathes ("Live", "Acum pe scenă").
export function LiveDot({ size = 8, color = C.brand }: { size?: number; color?: string }) {
  const a = useState(() => new Animated.Value(1))[0];
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 0.3, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(a, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [a]);
  return <Animated.View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: a }} />;
}

// Green scrolling strip from the top of the Beach, Please! app.
export function Ticker({ items }: { items: string[] }) {
  const x = useState(() => new Animated.Value(0))[0];
  const width = useRef(0);
  const row = items.flatMap((t) => [t, "▼"]);
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    const id = setTimeout(() => {
      if (!width.current) return;
      loop = Animated.loop(Animated.timing(x, { toValue: -width.current, duration: 28000, easing: Easing.linear, useNativeDriver: true }));
      loop.start();
    }, 300);
    return () => {
      clearTimeout(id);
      loop?.stop();
    };
  }, [x]);
  return (
    <View style={{ backgroundColor: C.brand, paddingVertical: 6, overflow: "hidden" }} accessibilityLabel={items.join(", ")}>
      <Animated.View style={{ flexDirection: "row", transform: [{ translateX: x }] }}>
        {[0, 1].map((k) => (
          <View
            key={k}
            style={{ flexDirection: "row", gap: 8, paddingRight: 8 }}
            onLayout={k === 0 ? (e) => (width.current = e.nativeEvent.layout.width) : undefined}
          >
            {[...row, ...row].map((t, i) => (
              <T key={i} v="heavy" size={11} color="#000">
                {t}
              </T>
            ))}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: C.surface,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.12)",
    overflow: "hidden",
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 18,
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
});

const kindStyle: Record<NonNullable<BtnProps["kind"]>, ViewStyle> = {
  primary: { backgroundColor: C.brand, shadowColor: C.brand, shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  quiet: { backgroundColor: "#191b19", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
  glass: { backgroundColor: C.material, borderWidth: 1, borderColor: C.edge2 },
  ghost: { backgroundColor: "rgba(255,255,255,0.06)" },
};
