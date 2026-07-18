import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/dal";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/input";
import { isStripeConfigured } from "@/lib/stripe/client";
import { confirmPaymentDemo, submitReview, createCheckoutSession } from "./actions";

const STAR_OPTIONS = [1, 2, 3, 4, 5] as const;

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

function stars(rating: number) {
  return "★".repeat(rating) + "☆".repeat(5 - rating);
}

function formatDateTime(d: Date) {
  return new Intl.DateTimeFormat("it-IT", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export default async function BookingPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const session = await requireSession();

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { lawyer: { include: { user: true } }, client: true, review: true },
  });

  if (!booking) {
    notFound();
  }

  const isOwnBooking =
    session.userId === booking.clientId || session.userId === booking.lawyer.userId;
  if (!isOwnBooking && session.role !== "ADMIN") {
    redirect("/");
  }

  const boundConfirmPayment = confirmPaymentDemo.bind(null, bookingId);
  const boundCreateCheckoutSession = createCheckoutSession.bind(null, bookingId);
  const boundSubmitReview = submitReview.bind(null, bookingId);

  const isClient = session.role === "CLIENT" && session.userId === booking.clientId;
  const consultationPast = booking.scheduledAt <= new Date();
  const canReview = isClient && booking.status === "CONFIRMED" && consultationPast;

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-6 py-16">
      <h1 className="font-serif text-2xl font-semibold text-foreground">
        Riepilogo prenotazione
      </h1>

      <Card className="flex flex-col gap-4 p-6">
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Avvocato</dt>
            <dd className="text-foreground">{booking.lawyer.user.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Cliente</dt>
            <dd className="text-foreground">{booking.client.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Data e ora</dt>
            <dd className="text-foreground">{formatDateTime(booking.scheduledAt)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Compenso</dt>
            <dd className="text-foreground">
              {booking.lawyer.priceFirstConsultationCents != null
                ? `${(booking.lawyer.priceFirstConsultationCents / 100).toFixed(0)} €`
                : "da concordare"}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Stato</dt>
            <dd>
              <Badge tone={STATUS_TONE[booking.status] ?? "neutral"}>
                {STATUS_LABEL[booking.status] ?? booking.status}
              </Badge>
            </dd>
          </div>
        </dl>

        {booking.status === "PENDING_PAYMENT" && isStripeConfigured() && (
          <div className="flex flex-col gap-3">
            <form action={boundCreateCheckoutSession}>
              <Button type="submit">Procedi al pagamento</Button>
            </form>
          </div>
        )}

        {booking.status === "PENDING_PAYMENT" && !isStripeConfigured() && (
          <div className="flex flex-col gap-3 rounded-lg bg-warning-muted p-4 text-sm text-warning-foreground">
            <p>
              Pagamento in modalità <strong>demo</strong>: Stripe Connect non è
              ancora configurato in questo ambiente (manca{" "}
              <code>STRIPE_SECRET_KEY</code>). Questo pulsante simula
              l&apos;esito positivo del pagamento.
            </p>
            <form action={boundConfirmPayment}>
              <Button type="submit">Simula pagamento riuscito</Button>
            </form>
          </div>
        )}

        {booking.status === "CONFIRMED" && (
          <p className="text-sm text-success">
            Prenotazione confermata. Il link della videochiamata è disponibile in{" "}
            <span className="font-medium">Le mie prenotazioni</span> il giorno
            dell&apos;appuntamento.
          </p>
        )}
      </Card>

      {canReview && (
        <Card className="flex flex-col gap-4 p-6">
          <h2 className="font-serif text-lg font-semibold text-foreground">
            Lascia una recensione
          </h2>
          <form action={boundSubmitReview} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-sm">
              Valutazione
              <select name="rating" required defaultValue="" className={`w-fit ${inputClasses}`}>
                <option value="" disabled>
                  Seleziona...
                </option>
                {STAR_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {stars(n)} ({n}/5)
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Commento (facoltativo)
              <textarea name="comment" rows={3} className={inputClasses} />
            </label>
            <Button type="submit" className="w-fit">
              Invia recensione
            </Button>
          </form>
        </Card>
      )}

      {booking.review && (
        <Card className="flex flex-col gap-2 p-6 text-sm">
          <h2 className="font-serif text-lg font-semibold text-foreground">La tua recensione</h2>
          <p className="text-lg text-accent" aria-label={`${booking.review.rating} su 5 stelle`}>
            {stars(booking.review.rating)}
          </p>
          {booking.review.comment && (
            <p className="text-foreground/90">{booking.review.comment}</p>
          )}
        </Card>
      )}
    </main>
  );
}
