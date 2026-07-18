import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { readSessionFromCookies, type SessionPayload } from "./session";

export const getSession = cache(async (): Promise<SessionPayload | null> => {
  return readSessionFromCookies();
});

// Reindirizza a /login se non autenticato. Se `role` è specificato e non
// corrisponde, reindirizza alla home (accesso negato) invece di esporre le
// pagine protette ad altri ruoli.
export async function requireSession(role?: SessionPayload["role"]) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (role && session.role !== role) {
    redirect("/");
  }
  return session;
}

export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  return prisma.user.findUnique({
    where: { id: session.userId },
    include: { lawyerProfile: true, clientProfile: true },
  });
});
