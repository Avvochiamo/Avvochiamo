import { prisma } from "@/lib/prisma";

// MVP: nessuna API pubblica del CNF disponibile per la verifica
// automatica dell'iscrizione all'albo. La verifica iniziale e i ricontrolli
// periodici sono gestiti manualmente da un ADMIN (upload tesserino/visura
// dell'Ordine), loggati per tracciabilità. Sostituibile in futuro con una
// integrazione diretta al Consiglio dell'Ordine, se resa disponibile.

export async function recordAlboVerification(
  lawyerId: string,
  result: "ACTIVE" | "SUSPENDED" | "REVOKED" | "PENDING",
  source: "manual_admin" | "cnf_api" = "manual_admin",
) {
  const lawyer = await prisma.lawyerProfile.findUniqueOrThrow({
    where: { id: lawyerId },
  });

  // Un esito non-attivo sospende sempre la visibilità del profilo. Un
  // esito attivo sblocca l'attivazione solo se il profilo era in attesa di
  // verifica: non riporta magicamente "ACTIVE" un profilo ancora DRAFT o
  // già sospeso per altri motivi (es. moderazione).
  const nextStatus =
    result === "ACTIVE"
      ? lawyer.status === "PENDING_VERIFICATION"
        ? "ACTIVE"
        : lawyer.status
      : "SUSPENDED";

  await prisma.$transaction([
    prisma.alboVerificationLog.create({
      data: { lawyerId, result, source },
    }),
    prisma.lawyerProfile.update({
      where: { id: lawyerId },
      data: {
        alboStatus: result,
        alboLastCheckedAt: new Date(),
        status: nextStatus,
      },
    }),
  ]);
}
