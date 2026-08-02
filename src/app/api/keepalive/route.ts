import { prisma } from "@/lib/prisma";

// Richiamata periodicamente da una Cron Job di Vercel (vedi vercel.json)
// solo per generare traffico verso il database: il piano gratuito di
// Supabase mette in pausa i progetti dopo un periodo di inattività.
export async function GET() {
  await prisma.user.count();
  return new Response("ok");
}
