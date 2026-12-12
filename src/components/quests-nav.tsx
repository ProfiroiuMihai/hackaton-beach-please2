"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/app/quests", label: "Misiuni" },
  { href: "/app/quests/feed", label: "Feed" },
  { href: "/app/quests/crew", label: "Gașca" },
];

// Misiuni · Feed · Gașca, inside the Quests tab.
export function QuestsNav({ floating = false }: { floating?: boolean }) {
  const path = usePathname();
  const active = (href: string) => (href === "/app/quests" ? path === href || /^\/app\/quests\/[0-9a-f-]{36}/.test(path) : path.startsWith(href));
  return (
    <nav className={`flex gap-1 rounded-full p-1 ${floating ? "glass" : "bg-white/[0.06]"}`}>
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={`flex-1 rounded-full px-4 py-2 text-center text-[13px] font-bold transition ${active(t.href) ? "bg-white text-black" : "text-white/75"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
