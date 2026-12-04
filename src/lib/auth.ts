import { getIronSession, IronSession } from "iron-session";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export interface SessionData {
  userId: string;
  email: string;
  name?: string;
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
  return prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, avatarUrl: true },
  });
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}
