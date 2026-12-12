"use client";

import { RotateCcw } from "lucide-react";
import { useTransition } from "react";
import { resetDemoAction } from "@/app/actions";

export function ResetDemo() {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (confirm("Ștergi clipurile, voturile și participanții din demo? Datele pregătite rămân.")) start(() => resetDemoAction());
      }}
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-3 text-sm text-muted hover:text-text disabled:opacity-50"
    >
      <RotateCcw size={14} className={pending ? "animate-spin" : ""} /> {pending ? "Se resetează…" : "Resetează demo-ul"}
    </button>
  );
}
