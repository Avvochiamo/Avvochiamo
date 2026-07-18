import { prisma } from "@/lib/prisma";

// Vincolo di prodotto (vedi ARCHITECTURE.md, sez. 1): il matching filtra e
// ordina solo per criteri oggettivi dichiarati dal professionista nel
// proprio profilo. Non deve mai restituire un singolo risultato: la scelta
// finale spetta sempre al cliente. Chi chiama questa funzione deve mostrare
// un messaggio esplicito se il numero di risultati è troppo basso, invece
// di far apparire un unico profilo come "scelta consigliata".
const MAX_RESULTS = 20;

export interface MatchCriteria {
  legalArea: string;
  remoteOrCity: string;
  budgetRangeMax?: number;
  language?: string;
}

export async function findMatchingLawyers(criteria: MatchCriteria) {
  const candidates = await prisma.lawyerProfile.findMany({
    where: {
      status: "ACTIVE",
      alboStatus: "ACTIVE",
      specializations: { has: criteria.legalArea },
      ...(criteria.budgetRangeMax
        ? { priceFirstConsultationCents: { lte: criteria.budgetRangeMax } }
        : {}),
      ...(criteria.language ? { languages: { has: criteria.language } } : {}),
      ...(criteria.remoteOrCity !== "remoto"
        ? { city: criteria.remoteOrCity }
        : { remoteAvailable: true }),
    },
    include: { reviews: true, user: true },
  });

  // Ordinamento per segnali oggettivi dichiarati (nessuna inferenza sul
  // merito del caso): prezzo crescente, poi numero di recensioni come
  // proxy di esperienza sulla piattaforma.
  return candidates
    .sort((a, b) => {
      const priceDiff =
        (a.priceFirstConsultationCents ?? Infinity) -
        (b.priceFirstConsultationCents ?? Infinity);
      if (priceDiff !== 0) return priceDiff;
      return b.reviews.length - a.reviews.length;
    })
    .slice(0, MAX_RESULTS);
}
