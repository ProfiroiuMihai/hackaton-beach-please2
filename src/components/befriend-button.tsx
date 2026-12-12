"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { befriendByCodeAction, type FriendCard } from "@/app/actions";
import { buzz } from "@/components/burst";
import { Matched } from "@/components/matched";

export function BefriendButton({
  code,
  already,
  me,
  other,
  myCrew,
}: {
  code: string;
  already: boolean;
  me: { name: string; color: string };
  other: { name: string; color: string; crew: string | null; status: string | null };
  myCrew: { id: string; name: string } | null;
}) {
  const [friend, setFriend] = useState<FriendCard | null>(null);
  const [pending, start] = useTransition();
  if (friend) return <Matched me={me} friend={friend} myCrew={myCrew} />;
  return (
    <>
      <span className="font-display grid h-28 w-28 place-items-center rounded-full text-5xl text-black" style={{ background: other.color }}>
        {other.name[0]}
      </span>
      <h1 className="font-display mt-5 text-5xl leading-none">{other.name}</h1>
      <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
        {other.crew && <span className="rounded-full bg-white/10 px-3 py-1 font-semibold">{other.crew}</span>}
        {other.status && <span className="rounded-full bg-white/10 px-3 py-1 font-semibold">{other.status}</span>}
      </div>
      <div className="mt-8 w-full max-w-xs space-y-2">
        {already ? (
          <div className="rounded-2xl bg-brand/15 py-4 font-bold text-brand">Sunteți deja prieteni ✓</div>
        ) : (
          <button
            disabled={pending}
            onClick={() =>
              start(async () => {
                setFriend(await befriendByCodeAction(code));
                buzz([40, 60, 40]);
              })
            }
            className="glow w-full rounded-2xl bg-brand py-4 font-extrabold text-black disabled:opacity-60"
          >
            {pending ? "…" : "Devenim prieteni"}
          </button>
        )}
        <Link href={`/app/u/${code}`} className="btn-quiet block rounded-2xl py-4 font-bold">
          Vezi profilul
        </Link>
      </div>
    </>
  );
}
