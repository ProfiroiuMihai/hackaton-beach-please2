"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { mergeCrewAction, type FriendCard } from "@/app/actions";
import { Burst } from "@/components/burst";

// "You are friends now", with the next step for crews.
export function Matched({
  me,
  friend,
  myCrew,
  onAgain,
}: {
  me: { name: string; color: string };
  friend: FriendCard;
  myCrew: { id: string; name: string } | null;
  onAgain?: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [merged, setMerged] = useState(false);
  const canAdd = Boolean(myCrew) && !friend.crewId;
  const canJoin = !myCrew && Boolean(friend.crewId);

  const merge = () =>
    start(async () => {
      await mergeCrewAction(friend.id);
      setMerged(true);
      router.refresh();
    });

  return (
    <div className="relative flex flex-col items-center text-center">
      <Burst emoji="🤝" count={10} spread={140} />
      <div className="relative flex h-28 items-center justify-center">
        <motion.span
          initial={{ x: -70, rotate: -15 }}
          animate={{ x: -18, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 12 }}
          className="font-display grid h-24 w-24 place-items-center rounded-full text-4xl text-black ring-4 ring-bg"
          style={{ background: me.color }}
        >
          {me.name[0]}
        </motion.span>
        <motion.span
          initial={{ x: 70, rotate: 15 }}
          animate={{ x: 18, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 12 }}
          className="font-display grid h-24 w-24 place-items-center rounded-full text-4xl text-black ring-4 ring-bg"
          style={{ background: friend.color }}
        >
          {friend.name[0]}
        </motion.span>
      </div>
      <div className="font-display mt-4 text-4xl leading-none">Gata, sunteți prieteni</div>
      <p className="mt-2 text-sm text-muted">
        Tu și <b className="text-text">{friend.name}</b>
        {friend.crewName ? ` (${friend.crewName})` : ""} vă vedeți acum în feed și în profil.
      </p>
      <div className="mt-6 flex w-full flex-col gap-2">
        {merged ? (
          <>
            <div className="rounded-2xl bg-brand/15 py-3 text-sm font-bold text-brand">Sunteți în aceeași gașcă ✓</div>
            <Link href="/app/quests?size=duo" className="glow rounded-2xl bg-brand py-4 text-center font-extrabold text-black">
              Hai la un quest împreună
            </Link>
          </>
        ) : canAdd ? (
          <button disabled={pending} onClick={merge} className="glow rounded-2xl bg-brand py-4 font-extrabold text-black disabled:opacity-60">
            {pending ? "Îl adăugăm…" : `Adaugă-l în ${myCrew!.name}`}
          </button>
        ) : canJoin ? (
          <button disabled={pending} onClick={merge} className="glow rounded-2xl bg-brand py-4 font-extrabold text-black disabled:opacity-60">
            {pending ? "Intrăm…" : `Intră în ${friend.crewName}`}
          </button>
        ) : myCrew && friend.crewId !== myCrew.id ? (
          <Link href="/app/quests/crew" className="glow rounded-2xl bg-brand py-4 text-center font-extrabold text-black">
            Trimite-i codul gaștii tale
          </Link>
        ) : null}
        <Link href={`/app/u/${friend.code}`} className="btn-quiet rounded-2xl py-4 font-bold">
          Vezi profilul lui {friend.name}
        </Link>
        {onAgain && (
          <button onClick={onAgain} className="py-3 text-sm font-semibold text-muted">
            Încă un prieten
          </button>
        )}
      </div>
    </div>
  );
}
