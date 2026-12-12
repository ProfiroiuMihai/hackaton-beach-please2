"use client";

import { motion } from "motion/react";

// A one-shot burst of emoji or dots, for 🔥, new friends and points.
export function Burst({ emoji = "🔥", count = 10, spread = 120, className = "" }: { emoji?: string; count?: number; spread?: number; className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 grid place-items-center ${className}`} aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.3;
        const dist = spread * (0.6 + ((i * 37) % 10) / 25);
        return (
          <motion.span
            key={i}
            className="absolute text-2xl"
            initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
            animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist - 30, scale: 1, opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
          >
            {emoji}
          </motion.span>
        );
      })}
    </div>
  );
}

export const buzz = (ms: number | number[] = 15) => {
  try {
    navigator.vibrate?.(ms);
  } catch {}
};
