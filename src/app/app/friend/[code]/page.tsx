import { notFound, redirect } from "next/navigation";
import { BefriendButton } from "@/components/befriend-button";
import { getFriends, getMyCrew, getParticipantByCode } from "@/lib/data";
import { getParticipant } from "@/lib/session";
import { STATUS_LABEL } from "@/lib/ui";

// Where someone's QR code lands: one tap to become friends.
export default async function FriendPage({ params }: PageProps<"/app/friend/[code]">) {
  const { code } = await params;
  const me = await getParticipant();
  if (!me) redirect(`/app/join?next=/app/friend/${code}`);
  const other = await getParticipantByCode(code);
  if (!other) notFound();
  if (other.id === me.id) redirect("/app/me");
  const [friends, crew, theirCrew] = await Promise.all([getFriends(me.id), getMyCrew(me.crew_id), getMyCrew(other.crew_id)]);
  const already = friends.some((f) => f.id === other.id);
  const status = other.status ? STATUS_LABEL[other.status] : null;
  return (
    <div className="flex min-h-[80dvh] flex-col items-center justify-center px-6 text-center">
      <BefriendButton
        code={other.code}
        already={already}
        me={{ name: me.name, color: me.avatar_color }}
        other={{ name: other.name, color: other.avatar_color, crew: theirCrew ? `${theirCrew.emoji} ${theirCrew.name}` : null, status: status ? `${status.emoji} ${status.text}` : null }}
        myCrew={crew ? { id: crew.id, name: crew.name } : null}
      />
    </div>
  );
}
