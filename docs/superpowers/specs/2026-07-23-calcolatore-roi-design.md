# Design — Calcolatore ROI AI Coworker (CVA)

Data: 2026-07-23
Stato: approvato dall'utente, in attesa di piano di implementazione

## 1. Obiettivo (North Star)

Web app a pagina singola che permette a un imprenditore/responsabile PMI di stimare
in tempo reale il risparmio (ore e €) ottenibile introducendo un "coworker AI" nei
propri processi, e — opzionalmente — di lasciare i propri dati di contatto per
ricevere il report in PDF e permettere a CVA di fare follow-up commerciale.

Il progetto è di CVA Srl (Torino, ICT/office automation, dal 1977). Tono di
comunicazione e stile visivo devono rispettare il brand book aziendale (vedi
sezione 6).

## 2. Stack tecnico

- **Frontend/Backend**: Next.js 14+ (App Router), React, TypeScript, Tailwind CSS
- **Hosting**: Vercel (piano Hobby/free)
- **Database**: Supabase (Postgres, free tier) — accesso solo server-side tramite
  service role key, nessuna policy RLS pubblica da gestire
- **Email**: Resend (free tier), mittente `CVA - Calcolatore ROI <noreply@cvaweb.it>`,
  dominio `cvaweb.it` da verificare su Resend in fase di deploy
- **PDF**: `@react-pdf/renderer` (nessuna dipendenza da Chromium headless)
- **Form/validazione**: `react-hook-form` + `Zod` — un unico schema Zod definisce
  la forma dei dati e viene riusato lato client (validazione in tempo reale) e
  lato server (API route), secondo il principio Data-First
- **Package manager**: npm
- Nessuna autenticazione utente lato cliente finale

## 3. Schema Dati (Data-First)

### Input — dati compilati dal cliente nel form

```typescript
type ROIInput = {
  numeroDipendenti: number;         // intero, >= 1
  oreSettimanaliRipetitive: number; // decimale, > 0
  costoOrarioMedio: number;         // decimale, > 0 (€/ora)
  reparto:
    | "amministrazione"
    | "vendite"
    | "assistenza_clienti"
    | "it_tecnico"
    | "marketing"
    | "altro";
  percentualeAutomazione: number;   // 20-80, default 50
  costoMensileAI?: number;          // decimale, >= 0, opzionale
};
```

### Output — risultato calcolato (sempre derivato da Input, mai la fonte di verità)

```typescript
type ROIResult = {
  oreRisparmiateSettimana: number;
  oreRisparmiateAnno: number;
  risparmioLordoAnnuo: number;
  costoAiAnnuo?: number;
  risparmioNettoAnnuo?: number;
  periodoPaybackMesi?: number;      // solo se risparmio mensile > costo mensile AI
  fraseSintesi: string;             // generata da template statico, non da LLM
};
```

### Formule di calcolo

```
oreRisparmiateSettimana = numeroDipendenti × oreSettimanaliRipetitive × (percentualeAutomazione / 100)
oreRisparmiateAnno = oreRisparmiateSettimana × 46   // 46 settimane lavorative (esclude ferie/festività)
risparmioLordoAnnuo = oreRisparmiateAnno × costoOrarioMedio

// Se costoMensileAI è stato inserito:
costoAiAnnuo = costoMensileAI × 12
risparmioNettoAnnuo = risparmioLordoAnnuo - costoAiAnnuo
periodoPaybackMesi = costoMensileAI / (risparmioLordoAnnuo / 12)   // se risparmio mensile > costo mensile
```

### Lead — riga della tabella `leads` in Supabase (creata solo se il cliente lascia l'email)

```typescript
type Lead = {
  id: string;              // uuid
  createdAt: string;       // timestamp
  nome: string | null;
  email: string;           // required
  azienda: string | null;
  input: ROIInput;         // jsonb
  risultato: ROIResult;    // jsonb
  statoInvio: "in_attesa" | "inviato" | "fallito";
};
```

## 4. Flusso di invio lead (robustezza)

Ordine delle operazioni nell'API route `app/api/lead/route.ts` (livello Navigation):

1. Valida l'input con lo schema Zod condiviso
2. Ricalcola `ROIResult` lato server (mai fidarsi del calcolo client)
3. Salva il lead su Supabase con `statoInvio = "in_attesa"` — **questo passo è
   critico e avviene per primo**: se anche l'invio email fallisce, il lead
   commerciale non va perso ed è visibile in `/admin`
4. Genera il PDF in memoria (`lib/pdf/ReportDocument.tsx`)
5. Invia l'email con Resend (allegato PDF)
6. Aggiorna `statoInvio` a `"inviato"` o `"fallito"` in base all'esito del passo 5
7. Risponde al client con conferma; se il passo 5 fallisce, il client vede comunque
   un messaggio onesto (es. "Il tuo report è stato salvato, ma l'invio email non è
   riuscito — il team CVA ti contatterà direttamente.")

Se il cliente non lascia l'email, nessuna delle operazioni 3-6 avviene: il
risultato resta visibile solo nella pagina, nessun dato viene salvato.

## 5. Struttura pagina e componenti

Pagina principale (`/`), mobile-first, single page:

1. **Header** — logo CVA (file JPEG fornito da CVA, sfondo bianco), titolo in
   font Lora, sottotitolo in tono caldo-professionale
2. **Form** (react-hook-form + Zod) — i 5 campi obbligatori + accordion
   "Calcolo avanzato" per il costo AI mensile opzionale, con tooltip esplicativi
3. **Card risultato** — calcolo in tempo reale (nessun submit necessario),
   sfondo `#EEEFF1`, numeri chiave in `#B41B14`, frase di sintesi dinamica,
   disclaimer finale
4. **Box cattura lead** — sempre visibile sotto il risultato, mai bloccante,
   campi Nome/Email/Azienda (solo email obbligatoria), CTA in stile brand
5. **Footer** — link/testo in colore salvia `#7A9E99`

**Pagina `/admin`** — login con password condivisa (`ADMIN_PASSWORD`) → cookie
di sessione httpOnly (firmato con `ADMIN_SESSION_SECRET`) → middleware Next.js
protegge le route `/admin/*` → tabella lead (nome, email, azienda, reparto,
risparmio stimato, stato invio, data). Stile essenziale, uso interno CVA.

## 6. Identità di brand (da Brand book CVA)

Fonte: `Loghi e brandbook/Brand book CVA.pdf` (fornito dall'utente).

**Colori ufficiali** (in `tailwind.config.ts` come `cva.red/ink/offwhite/sage`):

| Nome | Hex | Uso |
|---|---|---|
| Rosso CVA | `#B41B14` | CTA primarie, highlight, elementi direzionali |
| Inchiostro | `#243238` | Testi, header scuri |
| Bianco sporco | `#EEEFF1` | Sfondi, card |
| Salvia | `#7A9E99` | Link, micro-CTA, accenti secondari |

**Font**: il brand book indica Aptos Narrow (body) e Constantia (titoli), font
Microsoft non liberamente distribuibili per il web. Il brand book stesso
suggerisce alternative: usiamo **Inter** (body) e **Lora** (titoli H1/H2) via
`next/font/google`.

**Tono di voce**: caldo ma professionale (archetipo Caregiver, con tratti di
Saggio e Uomo comune). Regole di scrittura da applicare a copy dell'interfaccia,
email e PDF:
- Forma attiva, presente indicativo, frasi brevi (max ~20 parole)
- "Tu" (seconda persona singolare) sul sito, "voi" nelle email commerciali
- Lessico quotidiano, niente tecnicismi superflui
- CTA calde: *"Parliamone insieme"*, *"Contattaci per un confronto"*
- **Vietato**: linguaggio aggressivo o da marketing generico — *"Approfitta
  subito"*, *"Clicca qui per info"*, *"leader di settore"*, *"soluzioni a 360
  gradi"*

**Logo**: file `cva.jpeg` fornito (sfondo bianco, alta risoluzione), copiato in
`public/logo-cva.jpeg`. Nessuna versione trasparente disponibile al momento —
se in futuro CVA fornirà un PNG/SVG con sfondo trasparente, sarà sufficiente
sostituire il file in `public/` (nessuna modifica al codice necessaria, il
componente Header referenzia il file per nome).

## 7. Struttura file progetto (mappatura A.N.T. su convenzioni Next.js)

Per restare compatibili con le convenzioni standard di Next.js/Vercel (import
automatici, routing, tooling), i tre livelli del protocollo System Pilot sono
mappati così, invece di usare cartelle `/execution/` letterali:

- **Tools (T)** → `lib/` — moduli deterministici e testabili singolarmente:
  `lib/calculations.ts` (calcolo ROI puro), `lib/pdf/ReportDocument.tsx`
  (template PDF), `lib/resend.ts` (invio email), `lib/supabase.ts` (client DB),
  `lib/auth.ts` (verifica password/cookie), `lib/schema.ts` (schema Zod
  condiviso)
- **Navigation (N)** → `app/api/*/route.ts` (orchestrano i Tools nell'ordine
  giusto) e i componenti React che gestiscono lo stato UI
- **Architecture (A)** → `architecture/*.md`, una SOP per ciascun "engine":
  calcolo ROI, generazione PDF, invio email+lead, autenticazione admin

```
CLAUDE.md                    # Costituzione del progetto
.env.example / .env
README.md
memory/                      # task_plan, findings, progress, decisions
architecture/                # SOP per ogni engine
app/
  page.tsx                   # home
  admin/page.tsx             # tabella lead
  admin/login/page.tsx       # login
  api/lead/route.ts          # POST: valida, salva, genera PDF, invia email
  api/admin-login/route.ts   # POST: verifica password, imposta cookie
  layout.tsx
components/
  RoiForm.tsx
  ResultCard.tsx
  LeadCaptureForm.tsx
  AdminTable.tsx
lib/                         # Tools deterministici (vedi sopra)
supabase/migrations/         # schema tabella leads
public/logo-cva.jpeg
middleware.ts                # protezione /admin
.tmp/                        # solo per script di probe in fase L, non usato a runtime
```

## 8. Env vars e deployment

| Variabile | Uso |
|---|---|
| `SUPABASE_URL` | endpoint progetto Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | accesso server-only al DB (mai esposta al client) |
| `RESEND_API_KEY` | invio email |
| `ADMIN_PASSWORD` | password condivisa per `/admin` |
| `ADMIN_SESSION_SECRET` | firma del cookie di sessione admin |

Deploy: repo Git locale → push su GitHub → import su Vercel → configurazione
env vars su Vercel → verifica dominio `cvaweb.it` su Resend (record DNS). Il
README conterrà istruzioni passo-passo per creare gli account gratuiti
(Vercel, Supabase, Resend) e collegare tutto.

## 9. Fuori scope (per ora)

- Autenticazione utenti lato cliente finale
- Localizzazione multilingua (solo italiano)
- Notifiche automatiche a CVA oltre alla tabella `/admin` (es. Slack) — non
  richiesto, valutabile in futuro
- Editing/cancellazione lead da `/admin` (solo visualizzazione per ora)
