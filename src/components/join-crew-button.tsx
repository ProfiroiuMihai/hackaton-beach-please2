"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { joinCrewAction } from "@/app/actions";
import { buzz } from "@/components/burst";

export function JoinCrewButton({ code, hasCrew }: { code: string; hasCrew: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <>
      <button
        disabled={pending}
        onClick={() =>
          start(async () => {
            await joinCrewAction(code);
            buzz([30, 40, 30]);
            router.push("/app/quests/crew");
          })
        }
        className="glow w-full rounded-2xl bg-brand py-4 font-extrabold text-black disabled:opacity-60"
      >
        {pending ? "Intrăm…" : "Intru în gașcă"}
      </button>
      {hasCrew && <p className="mt-3 text-xs text-muted">Ieși automat din gașca de acum.</p>}
    </>
  );
}
