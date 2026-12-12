"use client";

import { AnimatePresence, motion } from "motion/react";
import { QrCode, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { ink } from "@/lib/ui";

export type Voucher = { id: string; emoji: string; title: string; sponsor: string; color: string; code: string; why: string };

// Prizes you've earned, each with a code to show at the sponsor's stand.
export function Vouchers({ items }: { items: Voucher[] }) {
  const [open, setOpen] = useState<Voucher | null>(null);
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 3);
  return (
    <>
      <div className="space-y-2">
        {shown.map((v) => (
          <button key={v.id} onClick={() => setOpen(v)} className="card flex w-full items-center gap-3 rounded-2xl p-3 text-left active:scale-[0.99]">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-2xl">{v.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-bold">{v.title}</span>
              <span className="block truncate text-[11px] text-muted">{v.why}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1">
              <span className="caps rounded-full px-1.5 py-0.5 text-[8px]" style={{ background: v.color, color: ink(v.color) }}>
                {v.sponsor}
              </span>
              <span className="flex items-center gap-1 text-[11px] font-bold text-brand">
                <QrCode size={12} /> Arată codul
              </span>
            </span>
          </button>
        ))}
        {items.length > 3 && (
          <button onClick={() => setAll(!all)} className="w-full rounded-2xl bg-white/[0.04] py-2.5 text-[12px] font-bold text-muted">
            {all ? "Arată mai puține" : `Vezi toate cele ${items.length} premii`}
          </button>
        )}
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
            className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-6 backdrop-blur"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs rounded-3xl bg-white p-5 text-center text-black"
            >
              <div className="flex justify-end">
                <button onClick={() => setOpen(null)} aria-label="Închide" className="grid h-8 w-8 place-items-center rounded-full bg-black/5">
                  <X size={16} />
                </button>
              </div>
              <div className="text-5xl">{open.emoji}</div>
              <div className="font-display mt-2 text-3xl leading-none">{open.title}</div>
              <div className="mt-1 text-sm text-black/60">Arată codul la standul {open.sponsor}</div>
              <div className="mt-4 flex justify-center">
                <QRCodeSVG value={open.code} size={180} level="M" />
              </div>
              <div className="mt-3 font-mono text-lg font-bold tracking-widest">{open.code}</div>
              <div className="mt-1 text-[11px] text-black/50">Un singur premiu pe cod · îl scanează cei de la stand</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
