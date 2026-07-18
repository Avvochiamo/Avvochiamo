"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/dal";
import { sendBookingConfirmedNotifications } from "@/lib/email/booking-notifications";
import { getStripe } from "@/lib/stripe/client";
import { PLATFORM_FEE_PERCENT } from "@/lib/stripe/config";

// Flusso reale: crea una sessione di pagamento Stripe Checkout con lo
// split verso l'account Connect dell'avvocato, e reindirizza lì il
// cliente. La conferma della prenotazione avviene solo quando Stripe
// notifica il pagamento riuscito tramite webhook (src/app/api/stripe/webhook),
// non a questo punto: qui si apre solo il pagamento.
export async function createCheckoutSession(bookingId: string) {
  const session = await requireSession("CLIENT");

  const booking = await prisma.booking.findUniqueOrThrow({
    where: { id: bookingId },
    include: { client: true, lawyer: { include: { user: true } } },
  });
  if (booking.clientId !== session.userId) {
    throw new Error("Non autorizzato.");
  }
  if (booking.status !== "PENDING_PAYMENT") {
    throw new Error("Questa prenotazione non è in attesa di pagamento.");
  }
  if (!booking.lawyer.stripeConnectedAccountId) {
    throw new Error("L'avvocato non ha ancora collegato un metodo per ricevere i pagamenti.");
  }
  const priceCents = booking.lawyer.priceFirstConsultationCents;
  if (!priceCents) {
    throw new Error("Il compenso non è stato indicato dall'avvocato.");
  }

  const stripe = getStripe();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const checkoutSession = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: booking.client.email,
    line_items: [
      {
        price_data: {
          currency: "eur",
          product_data: { name: `Prima consulenza con ${booking.lawyer.user.email}` },
          unit_amount: priceCents,
        },
        quantity: 1,
      },
    ],
    payment_intent_data: {
      application_fee_amount: Math.round((priceCents * PLATFORM_FEE_PERCENT) / 100),
      transfer_data: { destination: booking.lawyer.stripeConnectedAccountId },
    },
    metadata: { bookingId },
    success_url: `${appUrl}/prenotazioni/${bookingId}?payment=success`,
    cancel_url: `${appUrl}/prenotazioni/${bookingId}?payment=cancelled`,
  });

  if (!checkoutSession.url) {
    throw new Error("Impossibile creare la sessione di pagamento.");
  }

  redirect(checkoutSession.url);
}

// Simulazione locale del pagamento: Stripe Connect non è ancora
// configurato in questo ambiente (manca STRIPE_SECRET_KEY). In produzione
// questa azione sarà sostituita dal webhook di conferma di
// payment_intent.succeeded lato Stripe.
export async function confirmPaymentDemo(bookingId: string) {
  const session = await requireSession("CLIENT");

  const booking = await prisma.booking.findUniqueOrThrow({
    where: { id: bookingId },
    include: { client: true, lawyer: { include: { user: true } } },
  });
  if (booking.clientId !== session.userId) {
    throw new Error("Non autorizzato.");
  }

  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: "CONFIRMED",
      stripePaymentIntentId: `demo_${bookingId}`,
      videoRoomId: `demo-room-${bookingId}`,
    },
  });

  await sendBookingConfirmedNotifications({
    bookingId,
    clientEmail: booking.client.email,
    lawyerEmail: booking.lawyer.user.email,
    scheduledAt: booking.scheduledAt,
  });

  revalidatePath(`/prenotazioni/${bookingId}`);
  revalidatePath("/prenotazioni");
  revalidatePath("/lawyer/prenotazioni");
}

export async function submitReview(bookingId: string, formData: FormData) {
  const session = await requireSession("CLIENT");

  const rating = Number(formData.get("rating") ?? 0);
  const comment = String(formData.get("comment") ?? "").trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("Seleziona una valutazione da 1 a 5 stelle.");
  }

  const booking = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
  if (booking.clientId !== session.userId) {
    throw new Error("Non autorizzato.");
  }
  if (booking.status !== "CONFIRMED" || booking.scheduledAt > new Date()) {
    throw new Error("Puoi lasciare una recensione solo dopo la consulenza.");
  }

  await prisma.$transaction([
    prisma.review.create({
      data: {
        bookingId,
        clientId: session.userId,
        lawyerId: booking.lawyerId,
        rating,
        comment: comment || null,
      },
    }),
    prisma.booking.update({
      where: { id: bookingId },
      data: { status: "COMPLETED" },
    }),
  ]);

  revalidatePath(`/prenotazioni/${bookingId}`);
  revalidatePath(`/avvocati/${booking.lawyerId}`);
}
