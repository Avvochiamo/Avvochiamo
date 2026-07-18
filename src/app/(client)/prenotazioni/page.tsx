import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/dal";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "In attesa di pagamento",
  CONFIRMED: "Confermata",
  COMPLETED: "Conclusa",
  CANCELLED: "Annullata",
};

const STATUS_TONE: Record<string, "success" | "warning" | "neutral" | "danger"> = {
  PENDING_PAYMENT: "warning",
  CONFIRMED: "success",
  COMPLETED: "neutral",
  CANCELLED: "danger",
};

function formatDateTime(d: Date) {
  return new Intl.DateTimeFormat("it-IT", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export default async function PrenotazioniClientePage() {
  const session = await requireSession("CLIENT");

  const bookings = await prisma.booking.findMany({
    where: { clientId: session.userId },
    include: { lawyer: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <h1 className="font-serif text-3xl font-semibold text-foreground">Le tue prenotazioni</h1>

      {bookings.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nessuna prenotazione ancora.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {bookings.map((b) => (
            <li key={b.id}>
              <Card className="flex flex-col gap-2 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground">{b.lawyer.user.email}</span>
                  <Badge tone={STATUS_TONE[b.status] ?? "neutral"}>
                    {STATUS_LABEL[b.status] ?? b.status}
                  </Badge>
                </div>
                <span className="text-muted-foreground">{formatDateTime(b.scheduledAt)}</span>
                <div className="flex items-center gap-4 pt-1">
                  <Link href={`/prenotazioni/${b.id}`} className="text-primary underline">
                    Dettagli prenotazione
                  </Link>
                  {b.status === "CONFIRMED" && (
                    <Link href={`/consulenza/${b.id}`} className="text-primary underline">
                      Link videochiamata
                    </Link>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
