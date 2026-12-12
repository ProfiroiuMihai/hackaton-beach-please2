import { Redirect, useLocalSearchParams } from "expo-router";
import { BefriendButton } from "@/components/befriend-button";
import { ErrorView, Loading, Screen } from "@/components/ui";
import { useApi } from "@/lib/api";
import { STATUS_LABEL } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { CrewRow, Participant, PublicPerson } from "@/lib/types";

type Data = { me: Participant | null; myPhoto?: string | null; other?: PublicPerson; self?: boolean; already?: boolean; crew?: CrewRow | null; theirCrew?: CrewRow | null };

// Where someone's QR code lands: one tap to become friends.
export default function FriendScreen() {
  const { code = "" } = useLocalSearchParams<{ code: string }>();
  const { me } = useSession();
  const { data, error, reload } = useApi<Data>(me && code ? `friend/${encodeURIComponent(code)}` : null);
  if (!me) return <Redirect href={{ pathname: "/join", params: { next: `/friend/${code}` } }} />;
  if (error) return <ErrorView error={error.message === "Nu există" ? new Error("N-am găsit persoana") : error} onRetry={reload} />;
  if (!data?.other) return <Loading />;
  if (data.self) return <Redirect href="/me" />;
  const { other, already, crew, theirCrew } = data;
  const status = other.status ? STATUS_LABEL[other.status] : null;
  return (
    <Screen style={{ flexGrow: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 24 }}>
      <BefriendButton
        code={other.code}
        already={Boolean(already)}
        me={{ name: me.name, color: me.avatar_color, photo: data.myPhoto }}
        other={{ name: other.name, color: other.avatar_color, photo: other.photo, crew: theirCrew ? theirCrew.name : null, status: status ? `${status.emoji} ${status.text}` : null }}
        myCrew={crew ? { id: crew.id, name: crew.name } : null}
      />
    </Screen>
  );
}
