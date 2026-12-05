import { getIronSession, IronSession } from "iron-session";
import { cookies } from "next/headers";
import { db } from "./supabase";

export interface MetaPendingPage {
  id: string;
  name: string;
  token: string;
  ig?: { id: string; name: string };
}

export interface SessionData {
  userId: string;
  email: string;
  name?: string;
  metaPending?: { brandId: string; pages: MetaPendingPage[] };
}

const sessionOptions = {
  password: process.env.SESSION_SECRET || "dmflow-super-secret-session-key-change-in-production-32chars",
  cookieName: "dmflow_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax" as const,
  },
};

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session.userId) return null;
  const { data } = await db
    .from("User")
    .select("id, email, name, avatarUrl")
    .eq("id", session.userId)
    .maybeSingle();
  return data;
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}
