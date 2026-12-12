import { router } from "expo-router";
import { useState } from "react";
import { act } from "@/lib/api";
import { useSession } from "@/lib/session";
import { C } from "@/theme";
import { buzz } from "./burst";
import { Btn, T } from "./ui";

export function JoinCrewButton({ code, hasCrew }: { code: string; hasCrew: boolean }) {
  const { refresh } = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <Btn
        title={pending ? "Intrăm…" : "Intru în gașcă"}
        disabled={pending}
        onPress={async () => {
          setPending(true);
          setError("");
          try {
            await act("joinCrew", { code });
            buzz("success");
            await refresh();
            router.replace("/quests/crew");
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setPending(false);
          }
        }}
        style={{ width: "100%" }}
      />
      {hasCrew && (
        <T size={12} color={C.muted} style={{ marginTop: 12, textAlign: "center" }}>
          Ieși automat din gașca de acum.
        </T>
      )}
      {error ? (
        <T size={13} color={C.bad} style={{ marginTop: 8, textAlign: "center" }}>
          {error}
        </T>
      ) : null}
    </>
  );
}
