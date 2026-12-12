import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { get, setParticipantId } from "./api";
import type { Participant } from "./types";

// The web app keeps the participant in a cookie; the phone keeps the same id on the device.
const KEY = "fq_participant";
// Last known profile, so the app opens signed in even without signal.
const CACHE = "fq_participant_cache";

type Session = {
  ready: boolean;
  me: Participant | null;
  signIn: (p: Participant) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
};

const Ctx = createContext<Session | null>(null);

export function useSession() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession outside SessionProvider");
  return v;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Participant | null>(null);

  const refresh = useCallback(async () => {
    try {
      const { me } = await get<{ me: Participant | null }>("me");
      setMe(me);
      if (me) await AsyncStorage.setItem(CACHE, JSON.stringify(me));
      else {
        // Removed on the server (e.g. the demo was reset): start over.
        setParticipantId(null);
        await AsyncStorage.multiRemove([KEY, CACHE]);
      }
    } catch {
      // No signal: keep whoever is signed in.
    }
  }, []);

  useEffect(() => {
    (async () => {
      const id = await AsyncStorage.getItem(KEY);
      if (id) {
        setParticipantId(id);
        const cached = await AsyncStorage.getItem(CACHE);
        if (cached) setMe(JSON.parse(cached) as Participant);
        await refresh();
      }
      setReady(true);
    })();
  }, [refresh]);

  const signIn = useCallback(async (p: Participant) => {
    setParticipantId(p.id);
    await AsyncStorage.multiSet([
      [KEY, p.id],
      [CACHE, JSON.stringify(p)],
    ]);
    setMe(p);
  }, []);

  const signOut = useCallback(async () => {
    setParticipantId(null);
    await AsyncStorage.multiRemove([KEY, CACHE]);
    setMe(null);
  }, []);

  return <Ctx.Provider value={{ ready, me, signIn, signOut, refresh }}>{children}</Ctx.Provider>;
}
