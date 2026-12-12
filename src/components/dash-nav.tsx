"use client";

import { BarChart3, Clapperboard, LayoutDashboard, ListFilter, Map as MapIcon, PenLine, ShieldCheck, Smartphone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { setRoleAction } from "@/app/actions";
import type { Role } from "@/lib/session";
import { ink } from "@/lib/ui";
import { DEMO_NOTE } from "@/lib/sponsors";

const links = [
  { href: "/dashboard", label: "Prezentare", icon: LayoutDashboard },
  { href: "/dashboard/brief", label: "Brief nou", icon: PenLine },
  { href: "/dashboard/triage", label: "Triere AI", icon: ListFilter },
  { href: "/dashboard/review", label: "Clipuri", icon: ShieldCheck },
  { href: "/dashboard/promo", label: "Promo & test", icon: Clapperboard },
  { href: "/dashboard/report", label: "Raport", icon: BarChart3 },
  // Where the crowd is: the organizer's, never shown to a sponsor.
  { href: "/dashboard/live", label: "Harta festivalului", icon: MapIcon, admin: true },
];

export function DashNav({ role, sponsorName, sponsorColor }: { role: Role; sponsorName: string; sponsorColor: string }) {
  const path = usePathname();
  const [pending, start] = useTransition();
  return (
    <aside className="sticky top-0 flex h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface/50 px-4 py-6 max-md:w-16 max-md:px-2">
      <div className="px-2 max-md:hidden">
        <div className="font-display text-lg font-black">
          Festival <span className="text-brand">Quests</span>
        </div>
        <div className="text-xs text-muted">Beach, Please! · Dashboard</div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1 text-xs font-semibold max-md:hidden">
        {(["admin", "sponsor"] as const).map((r) => (
          <button
            key={r}
            disabled={pending}
            onClick={() => start(() => setRoleAction(r))}
            className={`rounded-xl px-2 py-2 transition ${role === r ? "bg-white text-black" : "text-muted"}`}
          >
            {r === "admin" ? "Organizator" : sponsorName}
          </button>
        ))}
      </div>
      {role === "sponsor" && (
        <div className="mt-2 rounded-xl px-3 py-2 text-[11px] font-semibold max-md:hidden" style={{ background: sponsorColor, color: ink(sponsorColor) }}>
          Vezi doar datele {sponsorName}
        </div>
      )}

      <nav className="mt-6 flex flex-1 flex-col gap-1">
        {links.filter((l) => !l.admin || role === "admin").map(({ href, label, icon: Icon }) => {
          const on = href === "/dashboard" ? path === href : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${on ? "bg-brand text-black" : "text-muted hover:bg-surface-2 hover:text-text"}`}
            >
              <Icon size={18} /> <span className="max-md:hidden">{label}</span>
            </Link>
          );
        })}
      </nav>

      <Link href="/app" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:text-text">
        <Smartphone size={18} /> <span className="max-md:hidden">Deschide aplicația</span>
      </Link>
      <p className="mt-3 px-3 text-[10px] leading-snug text-muted/70 max-md:hidden">{DEMO_NOTE}</p>
    </aside>
  );
}
