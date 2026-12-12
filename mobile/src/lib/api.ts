import Constants from "expo-constants";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

// The phone app talks to the web app's /api/mobile (Next.js). In development that is the
// computer running `pnpm dev`, found from the address Expo itself was loaded from.
function apiBase() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  if (host) return `http://${host}:3000`;
  return "http://localhost:3000";
}

export const API_URL = apiBase();

// Images and videos the web app serves from /public (festival media, quest covers).
export const media = (path: string | null | undefined) => (path ? (path.startsWith("http") ? path : `${API_URL}${path}`) : undefined);

// Who is calling. Set by the session provider; sent as a header, never in the URL.
let participantId: string | null = null;
export const setParticipantId = (id: string | null) => {
  participantId = id;
};
export const getParticipantId = () => participantId;

const headers = (): Record<string, string> => ({
  "content-type": "application/json",
  ...(participantId ? { "x-fq-participant": participantId } : {}),
});

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}/api/mobile/${path}`, { headers: headers() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "Nu merge serverul", res.status);
  return data as T;
}

// Runs one of the web app's server actions (see src/app/api/mobile/[...path]/route.ts).
export async function act<T = unknown>(name: string, body: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(`${API_URL}/api/mobile/action/${name}`, { method: "POST", headers: headers(), body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({ ok: false, error: "Nu merge serverul" }));
  if (!res.ok || !data.ok) throw new ApiError(data.error ?? "Ceva n-a mers", res.status);
  return data.result as T;
}

// Polled by leaderboards and vote counts, like the web app's useLive.
export async function getLive<T>(brand?: string): Promise<T> {
  const res = await fetch(`${API_URL}/api/live${brand ? `?brand=${brand}` : ""}`);
  return (await res.json()) as T;
}

// Loads a screen's data, reloads when the screen comes back into focus (the web app's
// router.refresh() after an action) and on demand with reload().
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | Error | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const alive = useRef(true);
  const id = getParticipantId();

  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      const d = await get<T>(path);
      if (alive.current) {
        setData(d);
        setError(null);
      }
    } catch (e) {
      if (alive.current) setError(e as Error);
    } finally {
      if (alive.current) setLoading(false);
    }
    // participant id is part of the request: reload when someone signs in or out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, id]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { data, error, loading, reload, setData };
}
