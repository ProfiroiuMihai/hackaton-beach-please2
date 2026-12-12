import { DashNav } from "@/components/dash-nav";
import { getBrand } from "@/lib/data";
import { getRole, SPONSOR_SLUG } from "@/lib/session";

export const dynamic = "force-dynamic";
// AI calls (clip checks, promo cuts) can take 10-20 s.
export const maxDuration = 60;

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const [role, sponsor] = await Promise.all([getRole(), getBrand(SPONSOR_SLUG)]);
  return (
    <div className="flex min-h-dvh">
      <DashNav role={role} sponsorName={sponsor?.name ?? "Sponsor"} sponsorColor={sponsor?.color ?? "#00c2a8"} />
      <main className="min-w-0 flex-1 px-6 py-6 lg:px-10">{children}</main>
    </div>
  );
}
