import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/dal";
import { LEGAL_AREAS, LANGUAGES } from "@/lib/legal-areas";
import { isStripeConfigured } from "@/lib/stripe/client";
import { getStripeAccountStatus } from "@/lib/stripe/connect";
import { LawFirmField } from "@/components/law-firm-field";
import {
  createLawyerProfile,
  updateLawyerProfile,
  addAvailability,
  connectStripeAccount,
} from "./actions";

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Bozza",
  PENDING_VERIFICATION: "In attesa di verifica",
  ACTIVE: "Attivo",
  SUSPENDED: "Sospeso",
};

function formatDateTime(d: Date) {
  return new Intl.DateTimeFormat("it-IT", { dateStyle: "medium", timeStyle: "short" }).format(d);
}

export default async function LawyerDashboardPage() {
  const session = await requireSession("LAWYER");

  const lawyer = await prisma.lawyerProfile.findUnique({
    where: { userId: session.userId },
    include: { availabilities: { orderBy: { startAt: "asc" } } },
  });

  let stripeChargesEnabled = false;
  if (lawyer?.stripeConnectedAccountId && isStripeConfigured()) {
    try {
      const status = await getStripeAccountStatus(lawyer.stripeConnectedAccountId);
      stripeChargesEnabled = status.chargesEnabled;
    } catch {
      stripeChargesEnabled = false;
    }
  }

  const profileForm = (
    <form
      action={lawyer ? updateLawyerProfile : createLawyerProfile}
      className="flex flex-col gap-4"
    >
      <div className="flex gap-4">
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Numero iscrizione albo
          <input
            name="alboNumber"
            required
            defaultValue={lawyer?.alboNumber}
            className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Ordine di appartenenza
          <input
            name="alboOrder"
            required
            defaultValue={lawyer?.alboOrder}
            placeholder="es. Ordine degli Avvocati di Milano"
            className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
          />
        </label>
      </div>

      <LawFirmField
        defaultPartOfLawFirm={lawyer?.partOfLawFirm ?? false}
        defaultLawFirmName={lawyer?.lawFirmName ?? ""}
      />

      <label className="flex flex-col gap-1 text-sm">
        Documento di iscrizione (tesserino o visura, immagine o PDF)
        <input
          name="document"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
          className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
        />
      </label>
      {lawyer?.verificationDocumentPath && (
        <p className="text-sm text-zinc-500">
          Documento caricato —{" "}
          <a
            href={`/api/documents/${lawyer.id}`}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            visualizza
          </a>
          .{" "}
          {lawyer.aiExtractedAt
            ? "Letto automaticamente: lo staff lo confronterà con i dati inseriti in fase di verifica."
            : "In attesa di lettura automatica (funzione AI non configurata in questo ambiente)."}
        </p>
      )}

      <label className="flex flex-col gap-1 text-sm">
        Bio
        <textarea
          name="bio"
          rows={3}
          defaultValue={lawyer?.bio ?? ""}
          className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
        />
      </label>

      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-1">Specializzazioni</legend>
        <div className="grid grid-cols-2 gap-2">
          {LEGAL_AREAS.map((area) => (
            <label key={area.value} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="specializations"
                value={area.value}
                defaultChecked={lawyer?.specializations.includes(area.value)}
              />
              {area.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-1">Lingue</legend>
        <div className="grid grid-cols-3 gap-2">
          {LANGUAGES.map((lang) => (
            <label key={lang.value} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="languages"
                value={lang.value}
                defaultChecked={lawyer?.languages.includes(lang.value)}
              />
              {lang.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex gap-4">
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Città
          <input
            name="city"
            defaultValue={lawyer?.city ?? ""}
            className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Compenso prima consulenza (€)
          <input
            name="priceEuro"
            type="number"
            min="0"
            step="1"
            defaultValue={
              lawyer?.priceFirstConsultationCents != null
                ? lawyer.priceFirstConsultationCents / 100
                : undefined
            }
            className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="remoteAvailable"
          defaultChecked={lawyer?.remoteAvailable ?? true}
        />
        Disponibile da remoto
      </label>

      <button
        type="submit"
        className="mt-2 h-11 w-fit rounded-full bg-foreground px-6 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
      >
        {lawyer ? "Salva modifiche" : "Invia per la verifica"}
      </button>
    </form>
  );

  return (
    <main className="mx-auto flex max-w-2xl flex-1 flex-col gap-10 px-6 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Il tuo profilo</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          {lawyer
            ? `Stato: ${STATUS_LABEL[lawyer.status]}. Sarai visibile in ricerca solo se attivo.`
            : "Compila il profilo: sarà visibile in ricerca solo dopo la verifica dell'iscrizione all'albo da parte del nostro staff."}
        </p>
      </div>

      {profileForm}

      {lawyer && (
        <div className="flex flex-col gap-8 border-t border-zinc-200 pt-8 dark:border-zinc-800">
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Disponibilità</h2>
            {lawyer.status !== "ACTIVE" && (
              <p className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
                Il profilo non è ancora attivo: gli slot creati non saranno
                prenotabili finché la verifica non è approvata.
              </p>
            )}
            <form action={addAvailability} className="flex flex-wrap items-end gap-4">
              <label className="flex flex-col gap-1 text-sm">
                Data e ora
                <input
                  name="startAt"
                  type="datetime-local"
                  required
                  className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Durata (minuti)
                <input
                  name="durationMinutes"
                  type="number"
                  defaultValue={30}
                  min={15}
                  step={15}
                  className="w-28 rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
                />
              </label>
              <button
                type="submit"
                className="h-11 rounded-full bg-foreground px-6 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
              >
                Aggiungi slot
              </button>
            </form>

            {lawyer.availabilities.length === 0 ? (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Nessuno slot ancora.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {lawyer.availabilities.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between rounded-md border border-zinc-200 px-4 py-2 text-sm dark:border-zinc-800"
                  >
                    <span>{formatDateTime(a.startAt)}</span>
                    <span className="text-zinc-500">{a.isBooked ? "Prenotato" : "Libero"}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-3 border-t border-zinc-200 pt-8 dark:border-zinc-800">
            <h2 className="text-lg font-semibold">Pagamenti</h2>
            {!isStripeConfigured() ? (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Pagamenti non ancora configurati in questo ambiente (manca{" "}
                <code>STRIPE_SECRET_KEY</code>). Le prenotazioni restano in modalità demo finché
                non viene impostata.
              </p>
            ) : stripeChargesEnabled ? (
              <p className="text-sm text-green-700 dark:text-green-400">
                Account Stripe collegato: puoi ricevere pagamenti per le tue consulenze.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {lawyer.stripeConnectedAccountId
                    ? "Il collegamento con Stripe non è ancora completo."
                    : "Collega un account Stripe per poter ricevere i pagamenti delle consulenze."}
                </p>
                <form action={connectStripeAccount}>
                  <button
                    type="submit"
                    className="h-11 w-fit rounded-full bg-foreground px-6 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
                  >
                    {lawyer.stripeConnectedAccountId ? "Completa il collegamento" : "Collega Stripe"}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
