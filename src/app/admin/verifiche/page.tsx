import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/dal";
import { approveLawyer, rejectLawyer } from "./actions";

function normalize(value: string | null) {
  return value?.trim().toLowerCase() ?? "";
}

function matches(declared: string, extracted: string | null) {
  if (!extracted) return null; // niente da confrontare
  return normalize(declared) === normalize(extracted);
}

function ComparisonRow({
  label,
  declared,
  extracted,
}: {
  label: string;
  declared: string;
  extracted: string | null;
}) {
  const isMatch = matches(declared, extracted);
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-zinc-500">{label}</span>
      <span className="text-right">
        <span className="block">dichiarato: {declared}</span>
        {extracted && (
          <span className={isMatch ? "block text-zinc-500" : "block text-red-600 dark:text-red-400"}>
            documento: {extracted} {isMatch === false && "⚠ non corrisponde"}
          </span>
        )}
      </span>
    </div>
  );
}

export default async function AdminVerifichePage() {
  await requireSession("ADMIN");

  const pending = await prisma.lawyerProfile.findMany({
    where: { status: "PENDING_VERIFICATION" },
    include: { user: true },
    orderBy: { createdAt: "asc" },
  });

  const others = await prisma.lawyerProfile.findMany({
    where: { status: { not: "PENDING_VERIFICATION" } },
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <main className="mx-auto flex max-w-2xl flex-1 flex-col gap-10 px-6 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Coda di verifica iscrizioni</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Verifica solo l&apos;iscrizione all&apos;albo e la regolarità
          presso il Consiglio dell&apos;Ordine dichiarato, non il merito
          delle consulenze.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">In attesa ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Nessuna richiesta in attesa.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {pending.map((lawyer) => (
              <li
                key={lawyer.id}
                className="flex flex-col gap-2 rounded-md border border-zinc-200 p-4 text-sm dark:border-zinc-800"
              >
                <div>
                  <span className="font-medium">{lawyer.user.email}</span>
                  <span className="ml-2 text-zinc-500">
                    Albo n. {lawyer.alboNumber} — {lawyer.alboOrder}
                  </span>
                </div>
                <div className="text-zinc-500">
                  {lawyer.specializations.join(", ") || "nessuna specializzazione indicata"}
                </div>

                {lawyer.verificationDocumentPath && (
                  <div className="flex flex-col gap-1 rounded-md border border-zinc-200 p-3 text-xs dark:border-zinc-800">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium">Lettura automatica documento (AI)</span>
                      <a
                        href={`/api/documents/${lawyer.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="underline"
                      >
                        apri documento
                      </a>
                    </div>
                    {!lawyer.aiExtractedAt ? (
                      <p className="text-zinc-500">
                        Lettura automatica non disponibile (ANTHROPIC_API_KEY non configurata in
                        questo ambiente) — verifica il documento a occhio.
                      </p>
                    ) : (
                      <>
                        <ComparisonRow
                          label="Numero albo"
                          declared={lawyer.alboNumber}
                          extracted={lawyer.aiExtractedAlboNumber}
                        />
                        <ComparisonRow
                          label="Ordine"
                          declared={lawyer.alboOrder}
                          extracted={lawyer.aiExtractedAlboOrder}
                        />
                        {lawyer.aiExtractedFullName && (
                          <p className="text-zinc-500">
                            Nome letto dal documento: {lawyer.aiExtractedFullName}
                          </p>
                        )}
                        {lawyer.aiExtractionNotes && (
                          <p className="mt-1 text-amber-700 dark:text-amber-400">
                            Nota AI: {lawyer.aiExtractionNotes}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                )}

                <div className="flex gap-2">
                  <form action={approveLawyer.bind(null, lawyer.id)}>
                    <button
                      type="submit"
                      className="h-9 rounded-full bg-foreground px-4 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
                    >
                      Attiva
                    </button>
                  </form>
                  <form action={rejectLawyer.bind(null, lawyer.id)}>
                    <button
                      type="submit"
                      className="h-9 rounded-full border border-zinc-300 px-4 transition-colors hover:bg-black/[.04] dark:border-zinc-700 dark:hover:bg-[#1a1a1a]"
                    >
                      Rifiuta
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Storico recente</h2>
        {others.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Nessun altro profilo.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {others.map((lawyer) => (
              <li
                key={lawyer.id}
                className="flex items-center justify-between rounded-md border border-zinc-200 px-4 py-2 text-sm dark:border-zinc-800"
              >
                <span>{lawyer.user.email}</span>
                <span className="text-zinc-500">{lawyer.status}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
