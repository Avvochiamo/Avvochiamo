import Link from "next/link";
import { findMatchingLawyers } from "@/lib/matching/match";
import { LEGAL_AREAS, LANGUAGES } from "@/lib/legal-areas";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/input";

function formatPrice(cents: number | null) {
  if (cents == null) return "compenso da concordare";
  return `${(cents / 100).toFixed(0)} €`;
}

export default async function CercaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const area = typeof params.area === "string" ? params.area : "";
  const mode = typeof params.mode === "string" ? params.mode : "remoto";
  const city = typeof params.city === "string" ? params.city : "";
  const lingua = typeof params.lingua === "string" ? params.lingua : "";
  const budget = typeof params.budget === "string" ? params.budget : "";

  const hasSearched = area !== "";
  const results = hasSearched
    ? await findMatchingLawyers({
        legalArea: area,
        remoteOrCity: mode === "citta" && city ? city : "remoto",
        language: lingua || undefined,
        budgetRangeMax: budget ? Number(budget) * 100 : undefined,
      })
    : [];

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold text-foreground">
          Trova il tuo avvocato
        </h1>
        <p className="text-muted-foreground">
          Rispondi alle domande per ottenere una rosa di profili compatibili.
          La scelta finale resta sempre tua.
        </p>
      </div>

      <Card className="p-6">
        <form className="flex flex-col gap-4" method="GET">
          <label className="flex flex-col gap-1 text-sm">
            Area del diritto
            <select name="area" defaultValue={area} required className={inputClasses}>
              <option value="" disabled>
                Seleziona...
              </option>
              {LEGAL_AREAS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="flex flex-col gap-2 text-sm">
            <legend className="mb-1">Modalità</legend>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="mode"
                  value="remoto"
                  defaultChecked={mode !== "citta"}
                  className="accent-primary"
                />
                Da remoto
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="mode"
                  value="citta"
                  defaultChecked={mode === "citta"}
                  className="accent-primary"
                />
                In presenza a:
              </label>
              <input
                name="city"
                defaultValue={city}
                placeholder="Città"
                className={`${inputClasses} py-1`}
              />
            </div>
          </fieldset>

          <div className="flex gap-4">
            <label className="flex flex-1 flex-col gap-1 text-sm">
              Lingua (opzionale)
              <select name="lingua" defaultValue={lingua} className={inputClasses}>
                <option value="">Indifferente</option>
                {LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-1 flex-col gap-1 text-sm">
              Budget massimo (€, opzionale)
              <input
                name="budget"
                type="number"
                min="0"
                defaultValue={budget}
                className={inputClasses}
              />
            </label>
          </div>

          <Button type="submit" className="mt-2 w-fit">
            Cerca
          </Button>
        </form>
      </Card>

      {hasSearched && (
        <div className="flex flex-col gap-3">
          <h2 className="font-serif text-xl font-semibold text-foreground">
            {results.length} {results.length === 1 ? "profilo trovato" : "profili trovati"}
          </h2>
          {results.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nessun avvocato verificato corrisponde a questi criteri al momento.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {results.map((lawyer) => (
                <li key={lawyer.id}>
                  <Link href={`/avvocati/${lawyer.id}`}>
                    <Card className="flex flex-col gap-1 p-4 text-sm transition-colors hover:border-primary/40 hover:shadow-md">
                      <span className="font-medium text-foreground">{lawyer.user.email}</span>
                      <span className="text-muted-foreground">
                        {lawyer.city ?? "Da remoto"} ·{" "}
                        {formatPrice(lawyer.priceFirstConsultationCents)}
                      </span>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </main>
  );
}
