# Avvochiamo

Marketplace digitale a due lati che mette in contatto privati e
micro-imprese con avvocati iscritti all'albo. Vedi [ARCHITECTURE.md](./ARCHITECTURE.md)
per il perimetro di prodotto (vincoli deontologici tradotti in regole
tecniche), i flussi e il data model.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind
- Prisma 7 + Postgres (driver adapter `@prisma/adapter-pg`)
- Autenticazione: sessioni JWT proprie (`jose` + cookie httpOnly), password con `bcryptjs` — non Supabase Auth, vedi nota sotto
- Stripe Connect (pagamenti, split piattaforma/avvocato)
- Daily.co (videochiamata integrata)
- Claude (Anthropic) come assistente alla verifica documenti — vedi sotto

> **Nota su Next.js 16**: questo progetto usa `src/proxy.ts` (non
> `middleware.ts` — il file convention è stato rinominato in questa
> versione). Deve stare dentro `src/`, allo stesso livello di `app/`,
> altrimenti Next.js non lo esegue silenziosamente (nessun errore, il file
> viene semplicemente ignorato).

## Sviluppo locale

Il progetto usa un Postgres locale installato via Homebrew
(`postgresql@16`), con database `avvochiamo` già creato e migrato. Per
avviarlo/fermarlo:

```bash
brew services start postgresql@16   # avvia in background
brew services stop postgresql@16    # ferma
```

1. `.env` è già configurato con `DATABASE_URL` verso il Postgres locale e
   `SESSION_SECRET`. Per passare a Supabase in futuro, basta sostituire
   `DATABASE_URL`; per rigenerare `SESSION_SECRET` usa `openssl rand -base64 32`
   (invalida tutte le sessioni attive).
2. Installa le dipendenze:

   ```bash
   npm install
   ```

3. Applica eventuali nuove migrazioni:

   ```bash
   npx prisma migrate dev
   ```

4. Crea il primo account admin (non esiste un flusso di registrazione admin
   via UI, va creato da riga di comando):

   ```bash
   npx prisma db seed
   ```

   Crea `admin@avvochiamo.local` / `changeme123` (sovrascrivibili con le
   variabili d'ambiente `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD`). Cambia
   la password appena possibile.

5. Avvia il server di sviluppo:

   ```bash
   npm run dev
   ```

   Apri [http://localhost:3000](http://localhost:3000).

### Flusso testato end-to-end

Registrazione (`/registrati`, ruolo avvocato) → completamento profilo su
`/lawyer/dashboard` (stato `PENDING_VERIFICATION`) → login admin →
approvazione su `/admin/verifiche` → il profilo compare in `/cerca` →
registrazione di un secondo account come cliente → prenotazione di uno slot
da `/avvocati/[id]` → pagamento **simulato** su `/prenotazioni/[bookingId]`
(Stripe non configurato) → stanza consulenza **demo** su
`/consulenza/[bookingId]` (Daily.co non configurato).

### Attivare Stripe Connect e Daily.co veri

Il codice di integrazione è già scritto e testato nel percorso di
fallback; per passare dalla modalità demo a quella reale basta valorizzare
le variabili d'ambiente, **senza altre modifiche al codice**:

1. **Stripe**: crea un account su [dashboard.stripe.com](https://dashboard.stripe.com),
   attiva Connect, imposta `STRIPE_SECRET_KEY` in `.env`. Configura un
   endpoint webhook (in locale con `stripe listen --forward-to localhost:3000/api/stripe/webhook`,
   in produzione l'URL pubblico `/api/stripe/webhook`) sull'evento
   `checkout.session.completed`, e imposta `STRIPE_WEBHOOK_SECRET` con il
   secret che Stripe fornisce per quell'endpoint.
2. Ogni avvocato deve poi cliccare **"Collega Stripe"** nella propria
   dashboard ([src/app/lawyer/dashboard/actions.ts](src/app/lawyer/dashboard/actions.ts):`connectStripeAccount`)
   per creare il proprio account Connect Express e completare
   l'onboarding ospitato da Stripe — senza questo, un cliente non può
   pagare quell'avvocato (l'azione di checkout lo blocca esplicitamente).
3. **Daily.co**: crea un account su [dashboard.daily.co](https://dashboard.daily.co),
   imposta `DAILY_API_KEY` in `.env`.
4. Da questo momento: il pulsante "Simula pagamento riuscito" scompare e
   viene sostituito da "Procedi al pagamento" (Stripe Checkout ospitato);
   la conferma della prenotazione avviene solo quando Stripe notifica il
   pagamento riuscito tramite webhook ([src/app/api/stripe/webhook/route.ts](src/app/api/stripe/webhook/route.ts)),
   non lato client — a quel punto viene creata anche la stanza Daily.co
   reale e la pagina `/consulenza/[bookingId]` mostra la videochiamata
   incorporata invece del placeholder.

La piattaforma trattiene una percentuale configurabile in
[src/lib/stripe/config.ts](src/lib/stripe/config.ts) (`PLATFORM_FEE_PERCENT`,
di default 20%) tramite `application_fee_amount` di Stripe Connect; il
resto va direttamente all'account Connect dell'avvocato via
`transfer_data.destination`.

Tutte le pagine sensibili (`/admin/**`, `/lawyer/dashboard`, dettaglio
prenotazione, stanza consulenza) richiedono login e controllano che
l'utente sia autorizzato a vedere quella risorsa specifica — verificato
provando ad aprire la prenotazione di un altro cliente: reindirizza alla
home invece di mostrare i dati. La protezione è a doppio livello: un
controllo ottimistico in `src/proxy.ts` (basato solo sul cookie) più un
controllo autorevole in ogni pagina/server action tramite
`requireSession()` (che tocca il database) — il proxy da solo non è mai
sufficiente per proteggere dati sensibili.

### Verifica albo assistita da AI

L'avvocato può allegare un documento (tesserino o visura ordinistica,
immagine o PDF) nel form profilo su `/lawyer/dashboard`. Se
`ANTHROPIC_API_KEY` è configurata, [src/lib/ai/verify-albo-document.ts](src/lib/ai/verify-albo-document.ts)
prova a leggere dal documento nome, numero di iscrizione e Ordine, e li
mostra nella coda `/admin/verifiche` accanto ai dati dichiarati
dall'avvocato, evidenziando eventuali discrepanze. **L'AI non attiva né
rifiuta mai un profilo da sola**: resta sempre l'admin a cliccare
"Attiva"/"Rifiuta" — coerente con l'assenza di un'API ufficiale del CNF
per la verifica automatica (vedi ARCHITECTURE.md §3.1). Senza la chiave
configurata, la sezione mostra semplicemente "lettura automatica non
disponibile" e l'admin verifica il documento a occhio tramite il link
"apri documento".

I documenti caricati sono serviti solo tramite `/api/documents/[lawyerId]`,
che richiede login e verifica che il richiedente sia il proprietario del
profilo o un admin — mai un URL diretto. In locale finiscono in `/uploads`
(fuori da `/public`, gitignored); in produzione vanno su Supabase Storage,
vedi sotto.

## Deploy in produzione

Il sito **non può** essere deployato così com'è: Vercel non ha un
filesystem persistente e non può raggiungere un Postgres in esecuzione sul
tuo Mac. Servono un database cloud e uno storage cloud prima del primo
deploy — il codice per entrambi è già pronto, gira in automatico appena
le variabili d'ambiente sono impostate.

### 1. Supabase (database + storage documenti)

1. Crea un account su [supabase.com](https://supabase.com) e un nuovo progetto.
2. **Database**: in *Project Settings → Database → Connection string*,
   copia:
   - la stringa **Transaction pooler** (porta `6543`) → `DATABASE_URL`
   - la stringa **Direct connection** (porta `5432`) → `DIRECT_URL`

   Supabase mostra anche una scheda "ORMs" con la stringa già formattata
   per Prisma (consigliato usare quella, gestisce automaticamente i
   parametri richiesti dal pooler).
3. **Storage**: in *Storage*, crea un bucket **privato** chiamato
   esattamente `lawyer-documents` (nessun file pubblico: l'accesso passa
   sempre dalla route protetta dell'app, mai da un URL diretto di
   Supabase).
4. In *Project Settings → API*, copia:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **service_role key** (non la `anon` key — quella ha accesso completo
     e va tenuta segreta, mai esposta al browser) → `SUPABASE_SERVICE_ROLE_KEY`
5. Applica lo schema al database appena creato (una tantum, dal tuo
   computer, con `DIRECT_URL` puntata a Supabase):

   ```bash
   npx prisma migrate deploy
   npx prisma db seed   # crea il primo account admin
   ```

### 2. Vercel

1. Crea un account su [vercel.com](https://vercel.com) e collega il
   repository GitHub del progetto ("Import Project").
2. In *Settings → Environment Variables*, imposta tutte le variabili di
   `.env.example` con i valori reali (Supabase del passo precedente,
   `SESSION_SECRET` generato con `openssl rand -base64 32`, e — quando
   pronti — le chiavi di Stripe/Daily.co/Resend/Anthropic). Finché una
   chiave non è impostata, quella funzionalità resta nel percorso demo già
   testato, senza errori.
3. Deploya. Ogni build futura esegue automaticamente
   `prisma migrate deploy` prima di `next build` (vedi script `build` in
   `package.json`): le migrazioni create in locale vengono applicate al
   database di produzione a ogni deploy, non serve rifarlo a mano.

### 3. Dominio

Una volta registrato presso un registrar (es. Register.it per `.it`,
Namecheap o Cloudflare per `.com`), collegalo in *Vercel → Settings →
Domains*: Vercel indica i record DNS esatti da aggiungere presso il tuo
registrar.

## Struttura

```
src/proxy.ts             controllo ottimistico di autenticazione/ruolo per route

src/app/
  page.tsx                          landing page
  (auth)/login, (auth)/registrati   login/registrazione (sessione propria, non Supabase)
  (client)/cerca                    questionario + matching
  (client)/avvocati/[id]            profilo pubblico avvocato + prenotazione slot
  (client)/prenotazioni             storico prenotazioni cliente (sessione)
  (client)/consulenza/[bookingId]   stanza video demo (condivisa cliente/avvocato)
  lawyer/dashboard                  profilo + disponibilità avvocato (sessione)
  lawyer/prenotazioni               agenda avvocato (sessione)
  admin/verifiche                   coda verifica iscrizioni albo (solo ADMIN)

src/lib/
  prisma.ts               client Prisma (driver adapter pg)
  auth/session.ts          cookie di sessione firmato (jose)
  auth/dal.ts              getSession()/requireSession() — data access layer
  auth/passwords.ts        hashing bcrypt
  matching/                logica di matching (criteri oggettivi dichiarati)
  stripe/                  client Stripe, Connect onboarding, config fee piattaforma
  daily/                   creazione stanze video (con fallback demo se non configurato)
  albo-verification/       registrazione esiti verifica iscrizione albo
  ai/                      pre-lettura AI dei documenti di iscrizione (assistiva, non decisionale)
  documents/               storage documenti: locale in sviluppo, Supabase Storage in produzione

prisma/schema.prisma     data model (vedi ARCHITECTURE.md §4)
prisma/seed.ts           bootstrap del primo account admin
```
