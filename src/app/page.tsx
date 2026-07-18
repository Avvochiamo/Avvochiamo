import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const FEATURES = [
  {
    title: "Avvocati verificati all'albo",
    description:
      "Ogni profilo è controllato dal nostro staff prima di comparire in ricerca, con ricontrollo continuativo dell'iscrizione all'albo.",
    icon: (
      <path
        d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z M9.5 12l2 2 3.5-4"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    title: "Matching trasparente",
    description:
      "Rispondi a poche domande e ottieni una rosa di profili compatibili per criteri oggettivi: la scelta finale resta sempre tua.",
    icon: (
      <>
        <circle cx="12" cy="12" r="8" strokeWidth="1.5" />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
        <path d="M12 4v3M12 17v3M4 12h3M17 12h3" strokeWidth="1.5" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: "Consulenza video in piattaforma",
    description:
      "Prenoti, paghi e ti colleghi tutto dentro Avvochiamo: nessun link esterno, nessuna registrazione di default.",
    icon: (
      <path
        d="M4 7.5A1.5 1.5 0 015.5 6h7A1.5 1.5 0 0114 7.5v9a1.5 1.5 0 01-1.5 1.5h-7A1.5 1.5 0 014 16.5v-9zM14 10l5-2.5v9L14 14"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="border-b border-border bg-muted/40">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 py-24 text-center">
          <h1 className="font-serif text-5xl font-semibold tracking-tight text-foreground">
            Trova l&apos;avvocato giusto, con fiducia.
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Avvocati verificati all&apos;albo, un questionario per orientarti
            e la prima consulenza in videochiamata, direttamente sulla
            piattaforma.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row">
            <LinkButton href="/cerca" variant="primary">
              Cerca un avvocato
            </LinkButton>
            <LinkButton href="/registrati" variant="secondary">
              Sei un avvocato?
            </LinkButton>
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-5xl gap-6 px-6 py-16 sm:grid-cols-3">
        {FEATURES.map((feature) => (
          <Card key={feature.title} className="flex flex-col gap-3 p-6">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              className="h-8 w-8 text-accent"
            >
              {feature.icon}
            </svg>
            <h2 className="font-serif text-lg font-semibold text-foreground">{feature.title}</h2>
            <p className="text-sm text-muted-foreground">{feature.description}</p>
          </Card>
        ))}
      </section>
    </div>
  );
}
