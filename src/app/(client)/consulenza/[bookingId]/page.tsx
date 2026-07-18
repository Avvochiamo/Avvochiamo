import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/dal";
import { DailyCallFrame } from "@/components/daily-call";

function formatDateTime(d: Date) {
  return new Intl.DateTimeFormat("it-IT", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export default async function ConsulenzaPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const session = await requireSession();

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { lawyer: { include: { user: true } }, client: true },
  });

  if (!booking) {
    notFound();
  }

  const isOwnBooking =
    session.userId === booking.clientId || session.userId === booking.lawyer.userId;
  if (!isOwnBooking && session.role !== "ADMIN") {
    redirect("/");
  }

  if (booking.status !== "CONFIRMED") {
    return (
      <main className="mx-auto flex max-w-lg flex-1 flex-col gap-4 px-6 py-16">
        <h1 className="text-2xl font-semibold">Consulenza non ancora disponibile</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Questa prenotazione è nello stato &quot;{booking.status}&quot;.
          Completa il pagamento prima di accedere alla stanza video.
        </p>
      </main>
    );
  }

  const isRealRoom = booking.videoRoomId?.startsWith("https://");

  return (
    <main className="mx-auto flex max-w-lg flex-1 flex-col gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Consulenza video</h1>
      <p className="text-zinc-500">
        {booking.lawyer.user.email} · {booking.client.email} ·{" "}
        {formatDateTime(booking.scheduledAt)}
      </p>

      {isRealRoom ? (
        <DailyCallFrame roomUrl={booking.videoRoomId!} />
      ) : (
        <div className="flex aspect-video items-center justify-center rounded-md border border-dashed border-zinc-300 bg-zinc-100 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900">
          <p className="max-w-xs px-4">
            Stanza video in modalità demo — Daily.co non è ancora configurato
            (manca <code>DAILY_API_KEY</code>). In produzione qui si aprirebbe
            la videochiamata reale (stanza <code>{booking.videoRoomId}</code>),
            senza registrazione di default, accessibile solo a cliente e
            avvocato.
          </p>
        </div>
      )}
    </main>
  );
}
