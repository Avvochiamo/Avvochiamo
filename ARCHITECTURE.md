# Avvochiamo — Architettura tecnica (MVP)

## 1. Perimetro di prodotto (vincoli deontologici → regole tecniche)

La piattaforma è un intermediario tecnologico, non uno studio legale né un servizio di consulenza. Questo vincolo (art. 37-41 Codice Deontologico Forense, divieto di accaparramento clientela e di intermediazione attiva) si traduce in regole di prodotto vincolanti, non aggirabili a livello di UX o di algoritmo:

- **Nessun parere legale generato dalla piattaforma.** Nessun contenuto (questionario, risultati di matching, chat automatica) può formulare una valutazione giuridica sul caso dell'utente. Il questionario raccoglie *categorie oggettive* (area del diritto, urgenza, città/da remoto, fascia di prezzo, lingua), mai fatti del caso da cui derivare un giudizio.
- **Rosa di profili, mai assegnazione univoca.** L'algoritmo di matching restituisce sempre una lista (minimo 3, se disponibili) di avvocati compatibili con i filtri dichiarati. La scelta finale è sempre dell'utente. Non esiste un endpoint che assegni un avvocato singolo in automatico.
- **Criteri di ranking dichiarati dai professionisti, non inferiti dal comportamento del caso.** Il ranking/matching usa solo campi che l'avvocato ha esplicitamente valorizzato nel proprio profilo (specializzazioni, fasce di compenso, disponibilità, lingue, sede) più eventuali segnali reputazionali oggettivi (recensioni verificate, tasso di risposta). Non si costruisce un modello che interpreta il "merito" del caso.
- **Nessuna interposizione nella relazione riservata.** La piattaforma non legge né archivia il contenuto della consulenza. Le videochiamate non sono registrate né trascritte di default. Non esiste una casella "invia il tuo caso all'avvocato" gestita dalla piattaforma prima del matching.
- **Verifica continuativa, non nel merito.** Il sistema verifica solo iscrizione all'albo e regolarità presso il Consiglio dell'Ordine competente (stato: attivo/sospeso/cancellato), con ricontrollo periodico. Nessuna valutazione di qualità delle prestazioni rese.

Queste regole vanno enforce sia in UI sia lato backend (es. l'API di matching non deve esporre un modo per restituire un solo risultato "consigliato" senza alternative).

## 2. Attori e ruoli

| Ruolo | Descrizione |
|---|---|
| `CLIENT` | Privato o micro-impresa che cerca un avvocato |
| `LAWYER` | Professionista iscritto all'albo, profilo verificato |
| `ADMIN` | Staff piattaforma: verifica iscrizioni, gestione dispute, moderazione |
| `SYSTEM` | Job automatici (ricontrollo albo, promemoria, riconciliazione pagamenti) |

## 3. Flussi principali

### 3.1 Onboarding avvocato
1. Registrazione (email, P.IVA, numero iscrizione albo, Ordine di appartenenza).
2. Verifica automatica/assistita presso il Consiglio dell'Ordine (dove disponibile via servizio esposto dal Consiglio Nazionale Forense o riscontro manuale da parte di ADMIN se non disponibile via API). L'avvocato può allegare un documento (tesserino/visura): un modello AI ne pre-legge nome, numero e Ordine e li confronta con i dati dichiarati, segnalando le discrepanze nella coda di verifica — resta solo un supporto alla revisione umana, non decide mai l'esito.
3. Compilazione profilo dichiarato: specializzazioni (tassonomia controllata), aree geografiche/da remoto, lingue, fascia di compenso prima consulenza, disponibilità (calendario).
4. Attivazione profilo → visibile in ricerca solo se stato albo = attivo.
5. Job periodico (es. settimanale) di ri-verifica stato albo; sospensione automatica della visibilità se lo stato non è più "attivo".

### 3.2 Ricerca e matching (cliente)
1. Cliente compila questionario strutturato (area del diritto, urgenza, modalità da remoto/in presenza + città, fascia di prezzo, lingua).
2. Motore di matching filtra e ordina per compatibilità dichiarata (non per contenuto del caso) → restituisce rosa di N profili.
3. Cliente consulta profili (bio, specializzazioni, compensi, recensioni verificate) e sceglie autonomamente.

### 3.3 Prenotazione e pagamento
1. Cliente seleziona uno slot di disponibilità dell'avvocato scelto.
2. Pagamento della prima consulenza tramite Stripe Connect (piattaforma come "platform account", avvocato come "connected account"; split automatico piattaforma/avvocato).
3. Conferma prenotazione → creazione stanza video (Daily.co) associata alla prenotazione, con link accessibile solo a cliente e avvocato nella finestra oraria prevista.

### 3.4 Consulenza
1. Alla data/ora prevista, entrambe le parti accedono alla videochiamata **solo dentro la piattaforma** (nessun link esterno scambiato).
2. Nessuna registrazione/trascrizione di default (leva di fiducia + vincolo deontologico su riservatezza).
3. A fine sessione: richiesta di recensione al cliente — valutazione 1-5 stelle più commento facoltativo, mai un giudizio sul "merito legale" del consiglio ricevuto.

### 3.5 Retention / anti-disintermediazione
- Tutta la comunicazione (messaggistica pre-consulenza, promemoria, videochiamata) resta nell'ambiente piattaforma.
- Numeri di telefono/email diretti non sono esposti nei profili pubblici prima della prenotazione.
- Eventuali consulenze successive alla prima possono essere ri-prenotate sulla piattaforma con le stesse modalità (nuovo pagamento/split), incentivando a restare nel circuito con comodità (storico, pagamento gestito, no attriti) piuttosto che per obbligo contrattuale rigido.

## 4. Data model (bozza)

```
User
  id, email, role[CLIENT|LAWYER|ADMIN], created_at, ...

LawyerProfile
  id, user_id → User
  albo_number, albo_order (Consiglio dell'Ordine), albo_status[ACTIVE|SUSPENDED|REVOKED]
  albo_last_checked_at
  bio, specializations[] (tassonomia controllata), languages[]
  remote_available: bool, city, price_first_consultation_cents
  stripe_connected_account_id
  status[DRAFT|PENDING_VERIFICATION|ACTIVE|SUSPENDED]

ClientProfile
  id, user_id → User
  type[INDIVIDUAL|MICRO_BUSINESS]

MatchingRequest
  id, client_id → User
  legal_area, urgency, remote_or_city, budget_range, language
  created_at

Availability
  id, lawyer_id → LawyerProfile
  start_at, end_at, is_booked: bool

Booking
  id, client_id, lawyer_id, availability_id
  status[PENDING_PAYMENT|CONFIRMED|COMPLETED|CANCELLED]
  stripe_payment_intent_id
  video_room_id
  scheduled_at

Review
  id, booking_id, client_id, lawyer_id
  rating (1-5 stelle), comment facoltativo (moderato, no giudizi sul merito legale)

AlboVerificationLog
  id, lawyer_id, checked_at, result, source
```

## 5. Stack tecnico

- **Frontend/Backend**: Next.js 14+ (App Router) + TypeScript, deploy su Vercel.
- **Database**: Postgres via Supabase (dà anche Auth e Storage per documenti di verifica iscrizione albo).
- **ORM**: Prisma.
- **Auth**: Supabase Auth (email/password + eventualmente SPID/CIE in futuro per identità professionale, non nell'MVP).
- **Pagamenti**: Stripe Connect (Standard o Express accounts per gli avvocati) — split payment piattaforma/professionista, gestione fatturazione.
- **Videochiamata**: Daily.co (stanze private generate per singola prenotazione, SDK React, nessuna registrazione di default).
- **Job schedulati**: verifica periodica stato albo, promemoria prenotazioni (Vercel Cron o servizio esterno tipo Trigger.dev).
- **Notifiche**: email transazionali (Resend o simile) per conferme, promemoria, esito verifica.

## 6. Struttura repo (proposta)

```
/app
  /(marketing)          → landing page pubblica
  /(auth)                → login, registrazione cliente/avvocato
  /(client)
    /cerca                → questionario + risultati matching
    /avvocati/[id]         → profilo pubblico avvocato
    /prenotazioni          → storico prenotazioni cliente
    /consulenza/[bookingId] → stanza video
  /(lawyer)
    /dashboard             → gestione profilo, disponibilità, verifica albo
    /prenotazioni          → agenda avvocato
    /consulenza/[bookingId] → stanza video
  /(admin)
    /verifiche              → coda verifica iscrizioni albo
/lib
  /matching               → logica di matching (criteri oggettivi dichiarati)
  /stripe
  /daily
  /albo-verification
/prisma
  schema.prisma
```

## 7. Prossimi passi

1. Installare Node.js (in corso lato utente).
2. Scaffolding progetto Next.js + Prisma + Supabase.
3. Implementare schema DB e migrazioni iniziali.
4. Flusso onboarding avvocato (senza integrazione reale al CNF per l'MVP: verifica manuale da parte di ADMIN con upload tesserino/visura ordine, automatizzabile in seguito).
5. Flusso matching + prenotazione + pagamento (Stripe test mode).
6. Integrazione videochiamata Daily.co.
