# Calcolatore ROI Digital CoWorker — CVA

App Next.js che stima il risparmio (ore/€) ottenibile da una PMI introducendo un Digital
CoWorker nei propri processi, con cattura lead opzionale (PDF via email) e area
admin per CVA.

## Stack

Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase, Resend,
`@react-pdf/renderer`, `react-hook-form` + Zod.

## Setup da zero

### 1. Clona e installa

```bash
git clone <url-repo>
cd calcolatore-roi-cva
npm install
```

### 2. Crea un progetto Supabase gratuito

1. Vai su https://supabase.com, crea un account/progetto gratuito
2. Apri **SQL Editor**, incolla ed esegui il contenuto di
   `supabase/migrations/001_create_leads.sql`
3. Vai in **Project Settings → API**, copia **Project URL** e **service_role key**
   (non la `anon` key)

### 3. Crea un account Resend gratuito

1. Vai su https://resend.com, crea un account gratuito
2. In **Domains**, aggiungi il dominio da cui invierai le email (es. `cvatechnology.it`) e
   configura i record DNS richiesti (la verifica può richiedere fino a 72 ore)
3. In **API Keys**, crea/copia una API key

### 4. Configura le variabili d'ambiente

Copia `.env.example` in `.env` e compila:

```
SUPABASE_URL=<project url da Supabase>
SUPABASE_SERVICE_ROLE_KEY=<service role key da Supabase>
RESEND_API_KEY=<api key da Resend>
ADMIN_PASSWORD=<scegli una password per /admin>
ADMIN_SESSION_SECRET=<stringa casuale, es. generata con: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
```

Il form di cattura lead richiede il consenso esplicito al trattamento dati
(checkbox obbligatoria, collegata all'informativa privacy pubblicata su
`https://www.cvaweb.it/cva_privacy.pdf`) — nessuna configurazione aggiuntiva
necessaria, il link è già nel codice.

### 5. Verifica i collegamenti esterni (Fase L)

```bash
npm run probe:supabase
npm run probe:resend
```

Entrambi devono stampare `OK`. Se il dominio email non è ancora verificato,
`probe:resend` lo segnala ma non blocca (è solo un requisito per il go-live).

### 6. Avvia in locale

```bash
npm run dev
```

Apri http://localhost:3000.

## Deploy su Vercel

1. Pusha il repo su GitHub
2. Su https://vercel.com, importa il repo (piano Hobby, gratuito)
3. In **Settings → Environment Variables**, aggiungi le stesse variabili di `.env`
4. Deploy

## Test

```bash
npm test
```

## Script di verifica manuale

- `npm run pdf:esempio` — genera `.tmp/esempio-report.pdf` da controllare a occhio
- `npm run email:test -- <tua-email>` — invia un report di prova a un indirizzo reale
- `npm run verifica:lead-crud` — crea/aggiorna/legge un lead di test su Supabase

## Sostituire logo e colori

- Logo: sostituisci `public/logo-cva.jpeg` con il nuovo file (stesso nome, o aggiorna
  il riferimento in `app/page.tsx`)
- Colori/font: modifica il blocco `@theme` in `app/globals.css`
