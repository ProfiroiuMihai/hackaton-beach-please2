import Link from "next/link";

export function SectionTitle({ children, href, more = "Toate" }: { children: React.ReactNode; href?: string; more?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between px-5">
      <h2 className="font-heavy text-[22px] leading-none">{children}</h2>
      {href && (
        <Link href={href} className="caps text-[10px] text-brand">
          {more} →
        </Link>
      )}
    </div>
  );
}
