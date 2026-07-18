import "server-only";
import { Resend } from "resend";

// Come per Stripe/Daily.co: se RESEND_API_KEY non è configurata (come in
// questo ambiente di sviluppo), l'invio viene loggato e saltato invece di
// rompere il flusso di prenotazione. In produzione basta valorizzare la
// chiave — nessun altro cambiamento richiesto.
export async function sendEmail(params: { to: string; subject: string; html: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL ?? "Avvochiamo <notifiche@avvochiamo.it>";

  if (!apiKey) {
    console.log(`[email] RESEND_API_KEY non configurata, invio saltato → ${params.to}: ${params.subject}`);
    return;
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({ from, ...params });

  if (error) {
    console.error(`[email] Invio non riuscito a ${params.to}:`, error);
  }
}
