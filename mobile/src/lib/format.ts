// Same helpers as the web app (src/lib/ui.ts), minus the Tailwind class merger.

export function timeLeft(iso: string | null) {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "încheiată";
  const h = Math.floor(ms / 3600_000);
  const m = Math.floor((ms % 3600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m} min`;
}

export const isOver = (iso: string | null) => iso != null && new Date(iso).getTime() <= Date.now();

// For a big number with a small caption: "30h" / "54 min rămase".
export function leftParts(iso: string | null) {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return { big: "gata", small: "s-a încheiat" };
  const h = Math.floor(ms / 3600_000);
  const m = Math.floor((ms % 3600_000) / 60_000);
  return h > 0 ? { big: `${h}h`, small: `${m}m rămase` } : { big: `${m}m`, small: "rămase" };
}

export const eur = (n: number) => new Intl.NumberFormat("ro-RO", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(n);

// Quest size by how many people it needs in the clip.
export function crewSize(min: number) {
  if (min >= 10) return { label: "Trib", short: `${min}+`, tone: "#e24cf8" };
  if (min >= 5) return { label: "Gașcă", short: `${min}+`, tone: "#ffc94d" };
  if (min >= 3) return { label: "Grup", short: `${min}+`, tone: "#00d4ff" }; // "Duo 3+" read as a contradiction
  if (min >= 2) return { label: "Duo", short: "2+", tone: "#00d4ff" };
  return { label: "Solo", short: "1+", tone: "#00ff00" };
}

export const STATUS_LABEL = {
  single: { text: "Single", emoji: "💚" },
  taken: { text: "Luat(ă)", emoji: "💜" },
  complicated: { text: "E complicat", emoji: "🌀" },
} as const;

export const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".", ",")}k` : String(n));

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : n >= 20 ? `de ${many}` : many}`;

// 7.75 -> "7,8" (Romanian decimal comma), the same rounding everywhere on screen and in AI prompts.
export const km1 = (km: number) => (Math.round(km * 10) / 10).toFixed(1).replace(".", ",");

// Readable text on a brand colour: black on light colours, white on dark ones.
export function ink(hex: string | null | undefined) {
  const h = (hex ?? "").replace("#", "");
  if (h.length !== 6) return "#000";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.32 ? "#000" : "#fff";
}

