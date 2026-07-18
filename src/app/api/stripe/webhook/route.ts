import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe/client";
import { createRoomForBooking } from "@/lib/daily/create-room-for-booking";
import { sendBookingConfirmedNotifications } from "@/lib/email/booking-notifications";

// Punto di conferma autorevole del pagamento: Stripe chiama questa route
// dopo l'esito reale della transazione, non il browser del cliente. Solo
// qui la prenotazione passa a CONFIRMED e si crea la stanza video — mai
// prima, per evitare di confermare consulenze mai pagate davvero.
export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return new Response("STRIPE_WEBHOOK_SECRET non configurata", { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  const rawBody = await request.text();

  if (!signature) {
    return new Response("Firma mancante", { status: 400 });
  }

  const stripe = getStripe();
  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    console.error("[stripe webhook] Firma non valida:", error);
    return new Response("Firma non valida", { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return new Response(null, { status: 200 });
  }

  const checkoutSession = event.data.object;
  const bookingId = checkoutSession.metadata?.bookingId;
  const paymentIntentId =
    typeof checkoutSession.payment_intent === "string" ? checkoutSession.payment_intent : null;

  if (!bookingId) {
    console.error("[stripe webhook] checkout.session.completed senza bookingId in metadata");
    return new Response(null, { status: 200 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { client: true, lawyer: { include: { user: true } }, availability: true },
  });

  if (!booking) {
    console.error(`[stripe webhook] Prenotazione ${bookingId} non trovata`);
    return new Response(null, { status: 200 });
  }

  if (booking.status !== "PENDING_PAYMENT") {
    // Evento duplicato (Stripe può reinviare lo stesso webhook più volte):
    // non rifare il lavoro una seconda volta.
    return new Response(null, { status: 200 });
  }

  const roomUrl = await createRoomForBooking(booking.id, booking.availability.endAt);

  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: "CONFIRMED",
      stripePaymentIntentId: paymentIntentId,
      videoRoomId: roomUrl,
    },
  });

  await sendBookingConfirmedNotifications({
    bookingId,
    clientEmail: booking.client.email,
    lawyerEmail: booking.lawyer.user.email,
    scheduledAt: booking.scheduledAt,
  });

  return new Response(null, { status: 200 });
}
