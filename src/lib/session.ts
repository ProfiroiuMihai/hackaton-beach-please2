import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import type { Participant } from "./types";

const PARTICIPANT = "fq_participant";
const ROLE = "fq_role";

export type Role = "admin" | "sponsor";
export const SPONSOR_SLUG = "coca-cola";

export async function getParticipant(): Promise<Participant | null> {
  const id = (await cookies()).get(PARTICIPANT)?.value;
  if (!id) return null;
  const { data } = await db.from("participants").select("*").eq("id", id).maybeSingle();
  return (data as Participant) ?? null;
}

export async function setParticipantCookie(id: string) {
  (await cookies()).set(PARTICIPANT, id, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30, path: "/" });
}

export async function clearParticipantCookie() {
  (await cookies()).delete(PARTICIPANT);
}

export async function getRole(): Promise<Role> {
  return (await cookies()).get(ROLE)?.value === "sponsor" ? "sponsor" : "admin";
}

export async function setRoleCookie(role: Role) {
  (await cookies()).set(ROLE, role, { sameSite: "lax", maxAge: 60 * 60 * 24 * 7, path: "/" });
}
