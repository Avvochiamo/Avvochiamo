"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/passwords";
import { createSession } from "@/lib/auth/session";

export interface SignupState {
  error?: string;
}

export async function signup(_prevState: SignupState, formData: FormData): Promise<SignupState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "");
  const clientType = String(formData.get("clientType") ?? "INDIVIDUAL");

  if (!email || !password) {
    return { error: "Email e password sono obbligatorie." };
  }
  if (password.length < 8) {
    return { error: "La password deve avere almeno 8 caratteri." };
  }
  if (role !== "CLIENT" && role !== "LAWYER") {
    return { error: "Seleziona se ti registri come cliente o come avvocato." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Esiste già un account con questa email." };
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role,
      ...(role === "CLIENT"
        ? {
            clientProfile: {
              create: {
                type: clientType === "MICRO_BUSINESS" ? "MICRO_BUSINESS" : "INDIVIDUAL",
              },
            },
          }
        : {}),
    },
  });

  await createSession({ userId: user.id, role: user.role });

  redirect(role === "LAWYER" ? "/lawyer/dashboard" : "/cerca");
}
