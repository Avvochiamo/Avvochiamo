"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/dal";
import { saveLawyerDocument } from "@/lib/documents/storage";
import { extractAlboDataFromDocument } from "@/lib/ai/verify-albo-document";
import { getStripe } from "@/lib/stripe/client";

function readProfileFields(formData: FormData) {
  const alboNumber = String(formData.get("alboNumber") ?? "").trim();
  const alboOrder = String(formData.get("alboOrder") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const remoteAvailable = formData.get("remoteAvailable") === "on";
  const priceEuro = Number(formData.get("priceEuro") ?? 0);
  const specializations = formData.getAll("specializations").map(String);
  const languages = formData.getAll("languages").map(String);
  const partOfLawFirm = formData.get("partOfLawFirm") === "si";
  const lawFirmName = String(formData.get("lawFirmName") ?? "").trim();

  if (!alboNumber || !alboOrder || specializations.length === 0) {
    throw new Error(
      "Numero di iscrizione, Ordine di appartenenza e almeno una specializzazione sono obbligatori.",
    );
  }

  return {
    alboNumber,
    alboOrder,
    bio: bio || null,
    city: city || null,
    remoteAvailable,
    priceFirstConsultationCents: priceEuro > 0 ? Math.round(priceEuro * 100) : null,
    specializations,
    languages,
    partOfLawFirm,
    lawFirmName: partOfLawFirm && lawFirmName ? lawFirmName : null,
  };
}

// Se l'avvocato ha allegato un documento (tesserino/visura), lo salva e
// prova a estrarne i dati via AI, come supporto alla revisione admin. Se
// non è stato allegato nulla, o l'estrazione fallisce, non blocca il
// salvataggio del resto del profilo.
async function processDocumentUpload(lawyerId: string, formData: FormData) {
  const file = formData.get("document");
  if (!(file instanceof File) || file.size === 0) {
    return;
  }

  const { relativePath, buffer, mimeType } = await saveLawyerDocument(lawyerId, file);
  const extraction = await extractAlboDataFromDocument(buffer, mimeType);

  await prisma.lawyerProfile.update({
    where: { id: lawyerId },
    data: {
      verificationDocumentPath: relativePath,
      aiExtractedFullName: extraction?.fullName ?? null,
      aiExtractedAlboNumber: extraction?.alboNumber ?? null,
      aiExtractedAlboOrder: extraction?.alboOrder ?? null,
      aiExtractionNotes: extraction?.notes ?? null,
      aiExtractedAt: extraction ? new Date() : null,
    },
  });
}

export async function createLawyerProfile(formData: FormData) {
  const session = await requireSession("LAWYER");
  const fields = readProfileFields(formData);

  const lawyer = await prisma.lawyerProfile.create({
    data: {
      userId: session.userId,
      ...fields,
      status: "PENDING_VERIFICATION",
      alboStatus: "PENDING",
    },
  });

  await processDocumentUpload(lawyer.id, formData);

  revalidatePath("/lawyer/dashboard");
}

export async function updateLawyerProfile(formData: FormData) {
  const session = await requireSession("LAWYER");
  const fields = readProfileFields(formData);

  const lawyer = await prisma.lawyerProfile.update({
    where: { userId: session.userId },
    data: fields,
  });

  await processDocumentUpload(lawyer.id, formData);

  revalidatePath("/lawyer/dashboard");
}

export async function addAvailability(formData: FormData) {
  const session = await requireSession("LAWYER");
  const lawyer = await prisma.lawyerProfile.findUniqueOrThrow({
    where: { userId: session.userId },
  });

  const startAtRaw = String(formData.get("startAt") ?? "");
  const durationMinutes = Number(formData.get("durationMinutes") ?? 30);

  if (!startAtRaw) {
    throw new Error("Data e ora di inizio obbligatorie.");
  }

  const startAt = new Date(startAtRaw);
  const endAt = new Date(startAt.getTime() + durationMinutes * 60_000);

  await prisma.availability.create({
    data: { lawyerId: lawyer.id, startAt, endAt },
  });

  revalidatePath("/lawyer/dashboard");
}

// Avvia (o riprende) l'onboarding Stripe Connect dell'avvocato, così può
// ricevere i pagamenti delle consulenze. Reindirizza al flusso ospitato da
// Stripe; al termine Stripe riporta l'utente sulla dashboard.
export async function connectStripeAccount() {
  const session = await requireSession("LAWYER");
  const lawyer = await prisma.lawyerProfile.findUniqueOrThrow({
    where: { userId: session.userId },
    include: { user: true },
  });

  const stripe = getStripe();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  let accountId = lawyer.stripeConnectedAccountId;
  if (!accountId) {
    // Accounts v2: questo account Stripe non accetta più la creazione di
    // account collegati v1 ("express") per nuove integrazioni Connect.
    // L'avvocato non è il merchant of record (il pagamento passa dal
    // conto della piattaforma con transfer_data.destination), quindi la
    // configurazione corretta è "recipient", non "merchant".
    const account = await stripe.v2.core.accounts.create({
      contact_email: lawyer.user.email,
      dashboard: "express",
      identity: { entity_type: "individual", country: "IT" },
      configuration: {
        recipient: {
          capabilities: {
            stripe_balance: { stripe_transfers: { requested: true } },
          },
        },
      },
      // Per una configurazione "recipient" pura, Stripe richiede che
      // entrambe le responsabilità siano della piattaforma (non è
      // disponibile l'assunzione del rischio da parte di Stripe stessa,
      // a differenza degli account "merchant").
      defaults: {
        responsibilities: {
          fees_collector: "application",
          losses_collector: "application",
        },
      },
    });
    accountId = account.id;
    await prisma.lawyerProfile.update({
      where: { id: lawyer.id },
      data: { stripeConnectedAccountId: accountId },
    });
  }

  const accountLink = await stripe.v2.core.accountLinks.create({
    account: accountId,
    use_case: {
      type: "account_onboarding",
      account_onboarding: {
        configurations: ["recipient"],
        refresh_url: `${appUrl}/lawyer/dashboard?stripe=refresh`,
        return_url: `${appUrl}/lawyer/dashboard?stripe=return`,
      },
    },
  });

  redirect(accountLink.url);
}
