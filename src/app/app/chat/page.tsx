import { ArrowLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { AGENTS } from "@/lib/agents";

// Messenger: pick an AI agent to talk to.
export default function ChatPage() {
  return (
    <div className="px-4 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <Link href="/app/me" aria-label="Înapoi la profil" className="mb-3 grid h-9 w-9 place-items-center rounded-full bg-white/10">
        <ArrowLeft size={18} />
      </Link>
      <div className="px-1">
        <div className="caps text-[10px] text-brand">Agenți AI · știu tot festivalul</div>
        <h1 className="font-display mt-1 text-[52px] leading-[0.85]">Chat</h1>
      </div>
      <ul className="mt-5 space-y-2.5">
        {AGENTS.map((a) => (
          <li key={a.id}>
            <Link href={`/app/chat/${a.id}`} className="card flex items-center gap-4 rounded-3xl p-3.5 pr-4">
              <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full text-2xl" style={{ background: `${a.color}26`, boxShadow: `inset 0 0 0 1.5px ${a.color}` }}>
                {a.emoji}
                <span className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-bg bg-brand" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-extrabold">{a.name}</span>
                <span className="block truncate text-[13px] text-muted">{a.tagline}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
