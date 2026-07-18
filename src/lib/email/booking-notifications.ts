import "server-only";
import { sendEmail } from "./resend";

function formatDateTime(d: Date) {
  return new Intl.DateTimeFormat("it-IT", { dateStyle: "full", timeStyle: "short" }).format(d);
}

interface BookingNotificationData {
  bookingId: string;
  clientEmail: string;
  lawyerEmail: string;
  scheduledAt: Date;
}

export async function sendBookingConfirmedNotifications(data: BookingNotificationData) {
  const when = formatDateTime(data.scheduledAt);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  await Promise.all([
    sendEmail({
      to: data.clientEmail,
      subject: "Prenotazione confermata su Avvochiamo",
      html: `
        <p>La tua consulenza con <strong>${data.lawyerEmail}</strong> è confermata per il <strong>${when}</strong>.</p>
        <p>Troverai il link della videochiamata nella sezione <a href="${appUrl}/prenotazioni">Le mie prenotazioni</a> quando è il momento di collegarti.</p>
      `,
    }),
    sendEmail({
      to: data.lawyerEmail,
      subject: "Nuova consulenza confermata",
      html: `
        <p>Hai una nuova consulenza confermata con <strong>${data.clientEmail}</strong> per il <strong>${when}</strong>.</p>
        <p>La trovi nella tua <a href="${appUrl}/lawyer/prenotazioni">agenda</a>.</p>
      `,
    }),
  ]);
}
