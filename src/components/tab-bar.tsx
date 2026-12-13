"use client";

import { Home, Map, Music, Trophy, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Floating frosted pill with five tabs, as in the Beach, Please! app. Dares sits in the middle with a "new" dot.
// Chat with the AI agents opens from a small button on Profil, so Profil stays lit there.
const tabs = [
  { href: "/app", label: "Home", icon: Home },
  { href: "/app/lineup", label: "Line-up", icon: Music },
  { href: "/app/quests", label: "Dares", icon: Trophy, dot: true },
  { href: "/app/map", label: "Map", icon: Map },
  { href: "/app/me", label: "Profil", icon: User },
];

export function TabBar() {
  const path = usePathname();
  const active = (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href) || (href === "/app/me" && path.startsWith("/app/chat")));
  return (
    <nav className="safe-bottom pointer-events-none absolute inset-x-0 bottom-0 z-30 px-3 unframed:fixed">
      <ul className="glass pointer-events-auto mx-auto flex max-w-[404px] items-center justify-between rounded-[30px] p-1.5">
        {tabs.map(({ href, label, icon: Icon, dot }) => {
          const on = active(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={`relative flex flex-col items-center gap-0.5 rounded-[24px] py-2 transition ${on ? "bg-white/[0.07] text-brand" : "text-white/80"}`}
              >
                <Icon size={22} strokeWidth={on ? 2.4 : 1.9} />
                <span className="text-[10px] font-semibold">{label}</span>
                {dot && !on && <span className="absolute right-[22%] top-1.5 h-2 w-2 rounded-full bg-brand shadow-[0_0_8px_#0f0]" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
