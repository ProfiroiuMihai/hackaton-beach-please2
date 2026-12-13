"use client";

import { ArrowLeft, ArrowUp, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { agentChatAction } from "@/app/actions";
import type { Agent, ChatTurn } from "@/lib/agents";

// Conversations live on the phone only (localStorage), one per agent.
const listeners = new Set<() => void>();
const keyOf = (id: string) => `bp-chat-${id}`;
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function save(id: string, turns: ChatTurn[]) {
  localStorage.setItem(keyOf(id), JSON.stringify(turns.slice(-40)));
  listeners.forEach((l) => l());
}
function parse(raw: string): ChatTurn[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((t) => t && (t.role === "user" || t.role === "assistant") && typeof t.text === "string") : [];
  } catch {
    return [];
  }
}

type AgentView = Pick<Agent, "id" | "name" | "emoji" | "color" | "hello" | "suggestions">;

export function ChatThread({ agent }: { agent: AgentView }) {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(keyOf(agent.id)) ?? "",
    () => "",
  );
  const turns = useMemo(() => parse(raw), [raw]);
  const [draft, setDraft] = useState("");
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [turns.length, pending]);

  const send = (text: string) => {
    const clean = text.trim();
    if (!clean || pending) return;
    const next: ChatTurn[] = [...turns, { role: "user", text: clean }];
    save(agent.id, next);
    setDraft("");
    start(async () => {
      let reply: string;
      try {
        reply = await agentChatAction(agent.id, next);
      } catch {
        reply = "N-am semnal acum. Mai încearcă în câteva secunde.";
      }
      save(agent.id, [...next, { role: "assistant", text: reply }]);
    });
  };

  return (
    <div className="flex min-h-full flex-col">
      <header className="glass sticky top-0 z-20 flex items-center gap-3 px-4 pb-3 pt-[max(env(safe-area-inset-top),0.9rem)]">
        <Link href="/app/chat" aria-label="Înapoi" className="grid h-9 w-9 place-items-center rounded-full bg-white/10">
          <ArrowLeft size={18} />
        </Link>
        <span className="grid h-10 w-10 place-items-center rounded-full text-xl" style={{ background: `${agent.color}26`, boxShadow: `inset 0 0 0 1.5px ${agent.color}` }}>
          {agent.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-extrabold">{agent.name}</div>
          <div className="flex items-center gap-1.5 text-[11px] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" /> {pending ? "scrie…" : "online · AI"}
          </div>
        </div>
        {turns.length > 0 && (
          <button onClick={() => save(agent.id, [])} aria-label="Șterge conversația" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-muted">
            <Trash2 size={16} />
          </button>
        )}
      </header>

      <div className="flex-1 space-y-2 px-4 pb-44 pt-4">
        <Bubble role="assistant" text={agent.hello} color={agent.color} />
        {turns.map((t, i) => (
          <Bubble key={i} role={t.role} text={t.text} color={agent.color} />
        ))}
        {pending && (
          <div className="flex">
            <div className="flex gap-1 rounded-3xl rounded-bl-md bg-white/[0.08] px-4 py-3.5">
              {[0, 1, 2].map((d) => (
                <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-white/60" style={{ animationDelay: `${d * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}
        {turns.length === 0 && (
          <div className="flex flex-wrap gap-2 pt-3">
            {agent.suggestions.map((s) => (
              <button key={s} onClick={() => send(s)} className="rounded-full px-3.5 py-2 text-[13px] font-semibold" style={{ background: `${agent.color}1f`, color: agent.color }}>
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={end} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
        className="absolute inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.9rem)] z-30 mx-auto flex max-w-[404px] items-center gap-2 unframed:fixed"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={600}
          placeholder={`Scrie-i lui ${agent.name}…`}
          className="glass min-w-0 flex-1 rounded-full px-5 py-3.5 text-base outline-none ring-brand/60 focus:ring-2"
        />
        <button type="submit" disabled={pending || !draft.trim()} aria-label="Trimite" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-black disabled:opacity-40">
          <ArrowUp size={20} strokeWidth={2.6} />
        </button>
      </form>
    </div>
  );
}

function Bubble({ role, text, color }: { role: ChatTurn["role"]; text: string; color: string }) {
  const mine = role === "user";
  return (
    <div className={`flex ${mine ? "justify-end" : ""}`}>
      <div
        className={`max-w-[82%] whitespace-pre-wrap rounded-3xl px-4 py-2.5 text-[15px] leading-snug ${mine ? "rounded-br-md bg-brand font-semibold text-black" : "rounded-bl-md bg-white/[0.08]"}`}
        style={mine ? undefined : { boxShadow: `inset 2px 0 0 ${color}` }}
      >
        {text}
      </div>
    </div>
  );
}
