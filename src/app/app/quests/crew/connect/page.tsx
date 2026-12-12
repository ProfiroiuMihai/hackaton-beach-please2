import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Connect } from "@/components/connect";
import { getMyCrew } from "@/lib/data";
import { getParticipant } from "@/lib/session";

export default async function ConnectPage() {
  const me = await getParticipant();
  if (!me) redirect("/app/join?next=/app/quests/crew/connect");
  const crew = await getMyCrew(me.crew_id);
  return (
    <div className="pt-[max(env(safe-area-inset-top),1rem)]">
      <div className="px-4">
        <Link href="/app/quests/crew" aria-label="Înapoi" className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
          <ArrowLeft size={18} />
        </Link>
      </div>
      <Connect me={{ name: me.name, color: me.avatar_color, code: me.code }} myCrew={crew ? { id: crew.id, name: crew.name } : null} />
    </div>
  );
}
