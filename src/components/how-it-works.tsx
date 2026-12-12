import { Gift, Video, Sparkles } from "lucide-react";

// How you win, in three words a step: pick the prize, film it, pick it up.
const STEPS = [
  { icon: Gift, text: "Alegi premiul" },
  { icon: Video, text: "Filmezi 15 sec" },
  { icon: Sparkles, text: "Îl iei la stand" },
];

export function HowItWorks() {
  return (
    <ol className="grid grid-cols-3 gap-2">
      {STEPS.map(({ icon: Icon, text }, i) => (
        <li key={text} className="card relative flex flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-brand text-black">
            <Icon size={18} strokeWidth={2.5} />
          </span>
          <span className="text-[12px] font-extrabold leading-tight">{text}</span>
          <span className="font-display absolute left-2.5 top-1.5 text-sm text-white/25">{i + 1}</span>
        </li>
      ))}
    </ol>
  );
}
