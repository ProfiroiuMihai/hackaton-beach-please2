"use client";

import { QRCodeSVG } from "qrcode.react";

export function QrCard({ url }: { url: string }) {
  const local = /localhost|127\.0\.0\.1/.test(url);
  return (
    <section className="rounded-2xl bg-white p-5 text-black">
      <div className="font-display text-lg font-black">Scanează și joacă</div>
      <div className="mt-3 flex justify-center">
        <QRCodeSVG value={url} size={180} level="M" />
      </div>
      <div className="mt-3 break-all text-center text-xs text-black/60">{url}</div>
      {local && (
        <div className="mt-2 rounded-lg bg-amber-100 p-2 text-[11px] text-amber-900">
          Pe localhost telefoanele nu ajung la aplicație. Deschide dashboard-ul pe adresa publică (Vercel).
        </div>
      )}
    </section>
  );
}
