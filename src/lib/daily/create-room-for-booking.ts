import "server-only";
import { createConsultationRoom } from "./rooms";

// Se DAILY_API_KEY non è configurata, restituisce un identificativo demo
// (nessuna videochiamata reale, solo il placeholder già mostrato in
// /consulenza/[bookingId]). Appena la chiave è impostata, crea una stanza
// privata reale, senza registrazione di default, che scade poco dopo la
// fine della consulenza.
export async function createRoomForBooking(bookingId: string, expiresAt: Date): Promise<string> {
  if (!process.env.DAILY_API_KEY) {
    return `demo-room-${bookingId}`;
  }

  const room = await createConsultationRoom(bookingId, expiresAt);
  return room.url;
}
