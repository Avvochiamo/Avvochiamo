import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/dal";
import { LEGAL_AREAS, LANGUAGES } from "@/lib/legal-areas";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MAX_PROPOSED_SLOTS } from "@/lib/booking/config";
import { bookSlot } from "./actions";

function labelFor(list: readonly { value: string; label: string }[], value: string) {
  return list.find((item) => item.value === value)?.label ?? value;
}

function stars(rating: number) {
  return "★".repeat(Math.round(rating)) + "☆".repeat(5 - Math.round(rating));
}

function formatDateTime(d: Date) {
  return new Intl.DateTimeFormat("it-IT", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export default async function AvvocatoProfiloPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const lawyer = await prisma.lawyerProfile.findUnique({
    where: { id },
    include: {
      user: true,
      reviews: true,
      availabilities: {
        where: { isBooked: false, startAt: { gte: new Date() } },
        orderBy: { startAt: "asc" },
        take: MAX_PROPOSED_SLOTS,
      },
    },
  });

  if (!lawyer || lawyer.status !== "ACTIVE") {
    notFound();
  }

  const session = await getSession();
  const boundBookSlot = bookSlot.bind(null, lawyer.id);

  const averageRating =
    lawyer.reviews.length > 0
      ? lawyer.reviews.reduce((sum, r) => sum + r.rating, 0) / lawyer.reviews.length
      : null;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Card className="flex flex-col gap-4 p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary font-serif text-xl font-semibold text-primary-foreground">
            {lawyer.user.email.charAt(0).toUpperCase()}
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="font-serif text-2xl font-semibold text-foreground">
              {lawyer.user.email}
            </h1>
            <div className="flex items-center gap-2">
              <Badge tone="success">Iscrizione verificata</Badge>
              <span className="text-sm text-muted-foreground">
                Albo n. {lawyer.alboNumber} — {lawyer.alboOrder}
              </span>
            </div>
          </div>
        </div>

        {lawyer.bio && <p className="text-sm text-foreground/90">{lawyer.bio}</p>}

        <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Specializzazioni</dt>
            <dd className="text-foreground">
              {lawyer.specializations.map((s) => labelFor(LEGAL_AREAS, s)).join(", ")}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Lingue</dt>
            <dd className="text-foreground">
              {lawyer.languages.map((l) => labelFor(LANGUAGES, l)).join(", ") || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Modalità</dt>
            <dd className="text-foreground">
              {lawyer.city ?? "—"}
              {lawyer.remoteAvailable ? " · disponibile da remoto" : ""}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Prima consulenza</dt>
            <dd className="text-foreground">
              {lawyer.priceFirstConsultationCents != null
                ? `${(lawyer.priceFirstConsultationCents / 100).toFixed(0)} €`
                : "da concordare"}
            </dd>
          </div>
        </dl>

        <p className="text-sm text-muted-foreground">
          {averageRating != null ? (
            <>
              <span className="text-accent" aria-label={`${averageRating.toFixed(1)} su 5 stelle`}>
                {stars(averageRating)}
              </span>{" "}
              {averageRating.toFixed(1)}/5 · {lawyer.reviews.length}{" "}
              {lawyer.reviews.length === 1 ? "recensione verificata" : "recensioni verificate"}
            </>
          ) : (
            "Nessuna recensione ancora"
          )}
        </p>
      </Card>

      <Card className="flex flex-col gap-4 p-6">
        <h2 className="font-serif text-lg font-semibold text-foreground">
          Prenota una prima consulenza
        </h2>
        {lawyer.availabilities.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nessuna disponibilità al momento: l&apos;avvocato non ha ancora indicato orari
            liberi.
          </p>
        ) : !session ? (
          <p className="text-sm text-muted-foreground">
            <Link href="/login" className="text-primary underline">
              Accedi
            </Link>{" "}
            o{" "}
            <Link href="/registrati" className="text-primary underline">
              registrati
            </Link>{" "}
            come cliente per prenotare uno slot.
          </p>
        ) : session.role !== "CLIENT" ? (
          <p className="text-sm text-muted-foreground">
            Solo un account cliente può prenotare una consulenza.
          </p>
        ) : (
          <form action={boundBookSlot} className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm text-muted-foreground">
                {lawyer.availabilities.length === 1
                  ? "Prossima disponibilità"
                  : "Scegli tra le prossime disponibilità"}
              </legend>
              <div className="flex flex-wrap gap-2">
                {lawyer.availabilities.map((a) => (
                  <label key={a.id} className="group cursor-pointer">
                    <input
                      type="radio"
                      name="availabilityId"
                      value={a.id}
                      required
                      className="peer sr-only"
                    />
                    <span className="inline-flex items-center rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40">
                      {formatDateTime(a.startAt)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Button type="submit" className="w-fit">
              Prenota
            </Button>
          </form>
        )}
      </Card>
    </main>
  );
}
