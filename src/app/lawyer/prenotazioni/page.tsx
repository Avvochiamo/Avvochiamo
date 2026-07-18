import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/dal";

function formatDateTime(d: Date) {
  return new Intl.DateTimeFormat("it-IT", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export default async function LawyerPrenotazioniPage() {
  const session = await requireSession("LAWYER");

  const lawyer = await prisma.lawyerProfile.findUnique({
    where: { userId: session.userId },
  });

  const bookings = lawyer
    ? await prisma.booking.findMany({
        where: { lawyerId: lawyer.id },
        include: { client: true },
        orderBy: { scheduledAt: "asc" },
      })
    : [];

  return (
    <main className="mx-auto flex max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Agenda</h1>

      {!lawyer ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Completa prima il tuo profilo nella{" "}
          <Link href="/lawyer/dashboard" className="underline">
            dashboard
          </Link>
          .
        </p>
      ) : bookings.length === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Nessuna prenotazione ricevuta ancora.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {bookings.map((b) => (
            <li key={b.id}>
              <Link
                href={`/prenotazioni/${b.id}`}
                className="flex items-center justify-between rounded-md border border-zinc-200 px-4 py-2 text-sm transition-colors hover:bg-black/[.03] dark:border-zinc-800 dark:hover:bg-white/[.04]"
              >
                <span>{b.client.email}</span>
                <span className="text-zinc-500">
                  {formatDateTime(b.scheduledAt)} · {b.status}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
