"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/dal";
import { recordAlboVerification } from "@/lib/albo-verification/verify";

export async function approveLawyer(lawyerId: string) {
  await requireSession("ADMIN");
  await recordAlboVerification(lawyerId, "ACTIVE", "manual_admin");
  revalidatePath("/admin/verifiche");
  revalidatePath("/cerca");
}

export async function rejectLawyer(lawyerId: string) {
  await requireSession("ADMIN");
  await recordAlboVerification(lawyerId, "SUSPENDED", "manual_admin");
  revalidatePath("/admin/verifiche");
  revalidatePath("/cerca");
}
