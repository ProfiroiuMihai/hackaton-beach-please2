// Beach, Please! look, same values as the web app's globals.css: near-black surfaces,
// neon green for actions, magenta for highlights, Anton for poster headlines, Montserrat for text.
export const C = {
  bg: "#050505",
  surface: "#0c0d0c",
  surface2: "#161816",
  surface3: "#232523",
  line: "rgba(255,255,255,0.09)",
  edge2: "rgba(255,255,255,0.14)",
  text: "#ffffff",
  muted: "rgba(255,255,255,0.62)",
  brand: "#00ff00",
  brand2: "#e24cf8",
  ok: "#3dff3d",
  bad: "#ff453a",
  wait: "#ffc94d",
  fire: "#ff7a00",
  material: "rgba(14,16,14,0.78)",
} as const;

// Loaded in the root layout with @expo-google-fonts.
export const F = {
  display: "Anton_400Regular",
  body: "Montserrat_500Medium",
  regular: "Montserrat_400Regular",
  semibold: "Montserrat_600SemiBold",
  bold: "Montserrat_700Bold",
  extrabold: "Montserrat_800ExtraBold",
  black: "Montserrat_900Black",
} as const;

// The purple poster gradient ("sunset" on the web).
export const SUNSET = ["#e24cf8", "#7a1cff", "#2a0a8c"] as const;

// Space the floating tab bar takes at the bottom of every screen.
export const TAB_SPACE = 112;
