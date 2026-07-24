# Consenso Privacy (GDPR) e Coerenza Brand — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aggiungere un consenso privacy obbligatorio e tracciato al form di cattura lead, e portare email e PDF del report alla piena coerenza con il brand book CVA (logo, font, colori, tono di voce "voi").

**Architecture:** Estende i Tools esistenti in `lib/` senza cambiare l'architettura del progetto (Data-First, un solo schema Zod condiviso, lead mai perso). Aggiunge un nuovo Tool minimo (`lib/logo.ts`) condiviso da PDF ed email. Rende `lib/resend.ts` testabile separando la costruzione del payload email (pura, testabile) dall'invio effettivo (side-effect verso l'API Resend).

**Tech Stack:** Stesso stack del progetto (Next.js 16, TypeScript, Zod 4, Vitest, `@react-pdf/renderer`, `resend`), più due nuove dipendenze verificate: `@fontsource/inter@5.3.0` e `@fontsource/lora@5.3.0` (font reali per il PDF, stessi font già usati sul sito).

## Global Constraints

- Nessuna nuova informativa privacy: si collega quella già pubblicata da CVA su `https://www.cvaweb.it/cva_privacy.pdf` (fornita dall'utente), non se ne scrive una nuova.
- Consenso: **una sola checkbox obbligatoria** nel form di cattura lead (nessun consenso marketing separato) — validata sia client (react-hook-form) sia server (API route), stesso principio "un solo schema Zod condiviso" già in uso nel progetto.
- Persistenza consenso: nuova colonna `consenso_privacy boolean not null default false` sulla tabella Supabase `leads`, per accountability GDPR. `created_at` (già esistente) funge da timestamp del consenso.
- Fuori scope: nessuna cancellazione lead da `/admin` (gestione manuale da pannello Supabase); nessuna modifica al sito pubblico (`app/page.tsx`, già coerente col brand book); nessun cambio al dominio mittente (`cvatechnology.it`) o al sito collegato (`cvaweb.it`, split intenzionale confermato dall'utente).
- **Logo**: file `public/logo-cva.jpeg` esistente, versione originale (rosso su sfondo bianco) — va usato sia nel PDF sia in calce all'email, per rispettare la regola del brand book ("nelle mail in calce, nei documenti ufficiali").
- **Colori brand** (tutti e 4 vanno usati nel PDF secondo le regole d'uso del brand book): `#B41B14` (Rosso CVA — titoli/evidenze), `#243238` (Inchiostro — testo principale), `#EEEFF1` (Bianco sporco — sfondi/card), `#7A9E99` (Salvia — elementi secondari).
- **Font**: Inter (corpo) e Lora (titoli) — stessi font già usati sul sito via `next/font/google`, da registrare nel PDF via `Font.register` di `@react-pdf/renderer` usando i file reali del pacchetto `@fontsource` (verificato: `@fontsource/inter@5.3.0` e `@fontsource/lora@5.3.0`, file `.woff` — non `.woff2` — in `node_modules/@fontsource/{inter,lora}/files/{inter,lora}-latin-{400,700}-normal.woff`; vedi nota sotto sul perché `.woff2` è stato scartato).
- **Tono email commerciali**: seconda persona plurale ("voi"), non "tu" (regola del brand book, diversa dal sito che usa "tu") — es. "trovate in allegato", "i vostri processi".
- **CTA calda da brand book**: *"Parliamone insieme"*.
- **Vietato**: linguaggio aggressivo/da marketing generico — *"Approfitta subito"*, *"Clicca qui per info"*, *"leader di settore"*, *"a 360 gradi"*.
- Verificato contro il codice sorgente reale installato in questo progetto (non assunto a memoria): l'`Attachment` di `resend@6.18.0` supporta `contentId?: string` — se impostato, l'allegato diventa un'immagine inline referenziabile nell'HTML con il prefisso `cid:`. `Font.register` di `@react-pdf/renderer` (pacchetto `@react-pdf/font`) accetta un path assoluto di filesystem come `src` (letto via `fontkit.open`, nessun bisogno di `require.resolve` o di un URL).
- **Correzione emersa durante l'implementazione del Task 7 (non nella verifica iniziale):** i file `.woff2` di `@fontsource/{inter,lora}` vengono aperti correttamente da `Font.register`/`fontkit.open`, ma fanno crashare `fontkit` con `RangeError: Offset is outside the bounds of the DataView` nella fase di subsetting/embedding durante `renderToStream` (fontkit 2.0.4, Node 24/Windows) — un problema che il solo controllo dei tipi TypeScript e la sola registrazione non rivelano, si manifesta solo generando davvero un PDF. I file `.woff` (non `.woff2`) della stessa versione dello stesso pacchetto funzionano correttamente end-to-end (verificato con una generazione reale del PDF). Usare quindi `.woff`, non `.woff2`, ovunque nel Task 7.
- Rischio noto per il go-live (da verificare dopo il primo deploy su Vercel, non bloccante per questo piano): i file font in `node_modules/@fontsource/**` sono letti a runtime via `path.join(process.cwd(), ...)`, un pattern non standard per l'output file tracing di Vercel. Se dopo il deploy `npm run pdf:esempio` o l'invio reale di un'email dovessero fallire per file mancanti, la soluzione è aggiungere in `next.config.mjs`:
  ```javascript
  const nextConfig = {
    outputFileTracingIncludes: {
      "/api/lead": ["./node_modules/@fontsource/inter/files/*", "./node_modules/@fontsource/lora/files/*"],
    },
  };
  ```
  (opzione reale di Next.js 16, verificata nei tipi installati — non è un placeholder, va aggiunta solo se il problema si presenta davvero dopo il deploy).

---

### Task 1: Migration Supabase — colonna consenso_privacy (checkpoint utente)

**Files:**
- Create: `supabase/migrations/002_add_consenso_privacy.sql`

**Interfaces:**
- Consumes: nulla
- Produces: colonna `consenso_privacy` sulla tabella `leads` in Supabase, consumata da Task 3 (`lib/supabase.ts`)

- [ ] **Step 1: Scrivi la migration**

```sql
alter table leads add column if not exists consenso_privacy boolean not null default false;
```

- [ ] **Step 2: Chiedi all'utente di eseguire la migration**

Chiedi all'utente di aprire l'**SQL Editor** del progetto Supabase esistente
(lo stesso già in uso per la tabella `leads`), incollare il contenuto di
`supabase/migrations/002_add_consenso_privacy.sql` ed eseguirlo.

- [ ] **Step 3: Verifica che il file `.env` sia presente con le credenziali reali**

Prima di procedere al Task 3 (che richiede una verifica live contro Supabase),
conferma con l'utente che `.env` esiste nella root del progetto con
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` validi (vedi
`README.md` per come ottenerli). Se manca, **fermati** e chiedi all'utente di
crearlo prima di proseguire oltre il Task 2.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/002_add_consenso_privacy.sql
git commit -m "Aggiungi migration Supabase per il consenso privacy"
```

---

### Task 2: Schema Zod condiviso — consensoPrivacy

**Files:**
- Modify: `lib/schema.ts`
- Modify: `lib/schema.test.ts`

**Interfaces:**
- Consumes: nulla (solo Zod, già installato)
- Produces: `leadCaptureSchema` con nuovo campo `consensoPrivacy: boolean`; `type LeadCaptureInput` aggiornato; `leadRowSchema`/`type Lead` con nuovo campo `consensoPrivacy: boolean` — consumati da Task 3 (`lib/supabase.ts`, `app/api/lead/route.ts`) e Task 4 (`LeadCaptureForm.tsx`)

- [ ] **Step 1: Aggiorna il test esistente e aggiungine di nuovi in `lib/schema.test.ts`**

Sostituisci l'intero blocco `describe("leadCaptureSchema", ...)` esistente con:

```typescript
describe("leadCaptureSchema", () => {
  const validLead = { email: "mario@esempio.it", consensoPrivacy: true };

  it("accepts an email-only submission with consent given", () => {
    const result = leadCaptureSchema.safeParse(validLead);
    expect(result.success).toBe(true);
  });

  it("rejects an invalid email", () => {
    const result = leadCaptureSchema.safeParse({ ...validLead, email: "non-valida" });
    expect(result.success).toBe(false);
  });

  it("rejects a missing email", () => {
    const result = leadCaptureSchema.safeParse({ consensoPrivacy: true });
    expect(result.success).toBe(false);
  });

  it("rejects a missing consensoPrivacy", () => {
    const { consensoPrivacy, ...withoutConsent } = validLead;
    const result = leadCaptureSchema.safeParse(withoutConsent);
    expect(result.success).toBe(false);
  });

  it("rejects consensoPrivacy set to false", () => {
    const result = leadCaptureSchema.safeParse({ ...validLead, consensoPrivacy: false });
    expect(result.success).toBe(false);
  });
});
```

- [ ] **Step 2: Esegui il test per verificare che fallisca**

Run: `npm test -- lib/schema.test.ts`
Expected: FAIL — i test su `consensoPrivacy` falliscono (`leadCaptureSchema` non ha ancora quel campo, quindi `validLead` con `consensoPrivacy: true` viene rifiutato per "unrecognized key" o comunque i nuovi test su rifiuto falliscono per assenza del campo).

- [ ] **Step 3: Aggiorna `lib/schema.ts`**

Sostituisci la definizione di `leadCaptureSchema`:

```typescript
export const leadCaptureSchema = z.object({
  nome: z.string().trim().max(200).optional().or(z.literal("")),
  email: z.string().trim().email("Inserisci un'email valida"),
  azienda: z.string().trim().max(200).optional().or(z.literal("")),
  consensoPrivacy: z.boolean().refine((v) => v === true, {
    message: "Devi accettare l'informativa privacy per procedere",
  }),
});
```

Aggiorna `leadRowSchema` aggiungendo il campo (dopo `statoInvio`):

```typescript
export const leadRowSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  nome: z.string().nullable(),
  email: z.string(),
  azienda: z.string().nullable(),
  input: roiInputSchema,
  risultato: roiResultSchema,
  statoInvio: z.enum(["in_attesa", "inviato", "fallito"]),
  consensoPrivacy: z.boolean(),
});
```

- [ ] **Step 4: Esegui il test per verificare che passi**

Run: `npm test -- lib/schema.test.ts`
Expected: PASS (11 test totali: 6 su `roiInputSchema` invariati, 5 su `leadCaptureSchema` — la vecchia suite ne aveva 3, ora 5)

- [ ] **Step 5: Commit**

```bash
git add lib/schema.ts lib/schema.test.ts
git commit -m "Aggiungi consensoPrivacy obbligatorio allo schema Zod condiviso"
```

---

### Task 3: Propagazione del consenso — Supabase, API route, script CRUD

**Files:**
- Modify: `lib/supabase.ts`
- Modify: `app/api/lead/route.ts`
- Modify: `scripts/verifica-lead-crud.ts`

**Interfaces:**
- Consumes: `Lead`, `ROIInput`, `ROIResult` da `lib/schema.ts` (Task 2, con `consensoPrivacy`)
- Produces: `createLead(data)` con nuovo campo obbligatorio `consensoPrivacy: boolean` nel parametro; `rowToLead` legge/scrive la colonna `consenso_privacy` — consumato da `app/api/lead/route.ts`

**Nota:** questo task richiede che la migration del Task 1 sia stata eseguita sul progetto Supabase reale e che `.env` contenga credenziali valide (verificato dall'utente al Task 1, Step 3).

- [ ] **Step 1: Aggiorna `lib/supabase.ts`**

Nel tipo `LeadRow`, aggiungi il campo dopo `stato_invio`:

```typescript
type LeadRow = {
  id: string;
  created_at: string;
  nome: string | null;
  email: string;
  azienda: string | null;
  input: ROIInput;
  risultato: ROIResult;
  stato_invio: Lead["statoInvio"];
  consenso_privacy: boolean;
};
```

In `rowToLead`, aggiungi il campo mappato:

```typescript
function rowToLead(row: LeadRow): Lead {
  return {
    id: row.id,
    createdAt: row.created_at,
    nome: row.nome,
    email: row.email,
    azienda: row.azienda,
    input: row.input,
    risultato: row.risultato,
    statoInvio: row.stato_invio,
    consensoPrivacy: row.consenso_privacy,
  };
}
```

In `createLead`, aggiorna la firma e l'insert:

```typescript
export async function createLead(data: {
  nome: string | null;
  email: string;
  azienda: string | null;
  input: ROIInput;
  risultato: ROIResult;
  consensoPrivacy: boolean;
}): Promise<Lead> {
  const supabase = getClient();
  const { data: row, error } = await supabase
    .from("leads")
    .insert({
      nome: data.nome,
      email: data.email,
      azienda: data.azienda,
      input: data.input,
      risultato: data.risultato,
      stato_invio: "in_attesa",
      consenso_privacy: data.consensoPrivacy,
    })
    .select()
    .single();

  if (error || !row) {
    throw new Error(`Impossibile salvare il lead: ${error?.message}`);
  }
  return rowToLead(row as LeadRow);
}
```

- [ ] **Step 2: Aggiorna `app/api/lead/route.ts`**

Nella chiamata a `createLead`, aggiungi il campo:

```typescript
  const lead = await createLead({
    nome: leadInput.nome || null,
    email: leadInput.email,
    azienda: leadInput.azienda || null,
    input,
    risultato,
    consensoPrivacy: leadInput.consensoPrivacy,
  });
```

(`leadInput` viene già da `leadCaptureSchema.safeParse(body.lead)` poche righe sopra — nessun altro cambiamento nel file.)

- [ ] **Step 3: Aggiorna `scripts/verifica-lead-crud.ts`**

Aggiungi `consensoPrivacy: true` nella chiamata a `createLead`:

```typescript
  const lead = await createLead({
    nome: "Test CRUD",
    email: "test-crud@esempio.it",
    azienda: "Esempio Srl",
    input: {
      numeroDipendenti: 5,
      oreSettimanaliRipetitive: 10,
      costoOrarioMedio: 20,
      reparto: "amministrazione",
      percentualeAutomazione: 50,
    },
    risultato: {
      oreRisparmiateSettimana: 25,
      oreRisparmiateAnno: 1150,
      risparmioLordoAnnuo: 23000,
      fraseSintesi: "Test",
    },
    consensoPrivacy: true,
  });
```

- [ ] **Step 4: Verifica che il progetto compili**

Run: `npx tsc --noEmit`
Expected: nessun errore (in particolare, nessun errore di tipo mancante su `consensoPrivacy` in nessuno dei tre file toccati)

- [ ] **Step 5: Verifica live contro Supabase reale**

Run: `npm run verifica:lead-crud`
Expected: `Lead creato: <uuid> in_attesa` poi `Stato dopo aggiornamento: inviato` poi `OK - CRUD lead funzionante`. Se fallisce con un errore sulla colonna `consenso_privacy` mancante, la migration del Task 1 non è stata eseguita correttamente — **fermati** e richiedi all'utente di ri-eseguirla.

Nota: crea una riga di test reale nel DB Supabase — può essere cancellata manualmente dal pannello Supabase dopo la verifica.

- [ ] **Step 6: Esegui la suite di test completa**

Run: `npm test`
Expected: tutti i test passano (nessuna regressione)

- [ ] **Step 7: Commit**

```bash
git add lib/supabase.ts app/api/lead/route.ts scripts/verifica-lead-crud.ts
git commit -m "Propaga il consenso privacy in Supabase, API route e script CRUD"
```

---

### Task 4: Checkbox di consenso nel form di cattura lead

**Files:**
- Modify: `components/LeadCaptureForm.tsx`

**Interfaces:**
- Consumes: `leadCaptureSchema`, `type LeadCaptureInput` da `lib/schema.ts` (Task 2, con `consensoPrivacy`)
- Produces: form che invia `consensoPrivacy` nel body POST a `/api/lead`, consumato da `app/api/lead/route.ts` (già aggiornato al Task 3)

- [ ] **Step 1: Aggiorna il form**

Nel blocco `<form>` di `components/LeadCaptureForm.tsx`, aggiungi la checkbox
subito prima del pulsante di invio, e leggi lo stato di validità per
disabilitare il pulsante:

```tsx
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { leadCaptureSchema, type LeadCaptureInput, type ROIInput } from "@/lib/schema";

type Stato = "idle" | "invio" | "inviato" | "fallito" | "errore";

export function LeadCaptureForm({ input }: { input: ROIInput }) {
  const [stato, setStato] = useState<Stato>("idle");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<LeadCaptureInput>({ resolver: zodResolver(leadCaptureSchema) });

  const consensoDato = watch("consensoPrivacy");

  async function onSubmit(lead: LeadCaptureInput) {
    setStato("invio");
    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, lead }),
      });
      if (!response.ok) {
        setStato("errore");
        return;
      }
      const body = await response.json();
      setStato(body.status === "inviato" ? "inviato" : "fallito");
    } catch {
      setStato("errore");
    }
  }

  if (stato === "inviato") {
    return (
      <p className="rounded-md bg-cva-offwhite p-4 text-cva-ink">
        Report inviato! Il team CVA potrebbe contattarti per approfondire.
      </p>
    );
  }

  if (stato === "fallito") {
    return (
      <p className="rounded-md bg-cva-offwhite p-4 text-cva-ink">
        Abbiamo salvato la tua richiesta, ma l&apos;invio dell&apos;email non è riuscito. Il
        team CVA ti contatterà direttamente.
      </p>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-3 rounded-md border border-gray-200 p-4"
    >
      <p className="font-medium text-cva-ink">Vuoi ricevere questo report in PDF via email?</p>
      <input
        placeholder="Nome"
        className="w-full rounded-md border border-gray-300 p-2"
        {...register("nome")}
      />
      <input
        placeholder="Email"
        className="w-full rounded-md border border-gray-300 p-2"
        {...register("email")}
      />
      {errors.email && <p className="text-sm text-cva-red">{errors.email.message}</p>}
      <input
        placeholder="Azienda"
        className="w-full rounded-md border border-gray-300 p-2"
        {...register("azienda")}
      />
      <label className="flex items-start gap-2 text-sm text-cva-ink">
        <input type="checkbox" className="mt-1" {...register("consensoPrivacy")} />
        <span>
          Ho letto e accetto l&apos;
          <a
            href="https://www.cvaweb.it/cva_privacy.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="text-cva-sage underline"
          >
            informativa privacy
          </a>
        </span>
      </label>
      {errors.consensoPrivacy && (
        <p className="text-sm text-cva-red">{errors.consensoPrivacy.message}</p>
      )}
      <button
        type="submit"
        disabled={stato === "invio" || !consensoDato}
        className="rounded-md bg-cva-red px-4 py-2 text-white disabled:opacity-50"
      >
        {stato === "invio" ? "Invio in corso..." : "Invia il mio report"}
      </button>
      {stato === "errore" && <p className="text-sm text-cva-red">Qualcosa è andato storto, riprova.</p>}
    </form>
  );
}
```

- [ ] **Step 2: Verifica che il progetto compili**

Run: `npx tsc --noEmit`
Expected: nessun errore

- [ ] **Step 3: Commit**

```bash
git add components/LeadCaptureForm.tsx
git commit -m "Aggiungi checkbox obbligatoria di consenso privacy al form di cattura lead"
```

---

### Task 5: Verifica end-to-end del consenso privacy

**Files:** nessuno (solo verifica manuale)

**Interfaces:**
- Consumes: tutto quanto prodotto dai Task 1-4
- Produces: conferma che il flusso di consenso funziona dal browser fino a Supabase

- [ ] **Step 1: Avvia il server di sviluppo**

Run: `npm run dev`, apri `http://localhost:3000`

- [ ] **Step 2: Compila il form ROI e prova il box di cattura lead senza spuntare la checkbox**

Compila i campi obbligatori del calcolatore, poi nel box "Vuoi ricevere questo
report in PDF via email?" inserisci un'email valida ma **non** spuntare la
checkbox privacy. Expected: il pulsante "Invia il mio report" resta
disabilitato (grigio, non cliccabile).

- [ ] **Step 3: Spunta la checkbox e invia**

Spunta la checkbox, invia il form. Expected: il pulsante si abilita, l'invio
va a buon fine (messaggio "Report inviato!" o "Abbiamo salvato la tua
richiesta..." se l'email fallisce — in entrambi i casi il lead deve risultare
salvato).

- [ ] **Step 4: Verifica in `/admin` che il lead sia stato salvato**

Accedi a `/admin` con `ADMIN_PASSWORD` (da `.env`), conferma che il nuovo lead
compare nella tabella.

- [ ] **Step 5: Ferma il server di sviluppo**

Interrompi `npm run dev`.

- [ ] **Step 6: Commit (se non ci sono modifiche di codice, salta questo step)**

Nessun file da committare in questo task — è solo verifica.

---

### Task 6: Tool condiviso per il logo (lib/logo.ts)

**Files:**
- Create: `lib/logo.ts`

**Interfaces:**
- Consumes: `public/logo-cva.jpeg` (file esistente)
- Produces: `LOGO_BUFFER: Buffer` — consumato da Task 7 (`lib/pdf/ReportDocument.tsx`) e Task 8 (`lib/resend.ts`)

- [ ] **Step 1: Scrivi `lib/logo.ts`**

```typescript
import fs from "node:fs";
import path from "node:path";

export const LOGO_BUFFER: Buffer = fs.readFileSync(
  path.join(process.cwd(), "public", "logo-cva.jpeg")
);
```

- [ ] **Step 2: Verifica che il progetto compili**

Run: `npx tsc --noEmit`
Expected: nessun errore

- [ ] **Step 3: Commit**

```bash
git add lib/logo.ts
git commit -m "Aggiungi Tool condiviso per il buffer del logo CVA"
```

---

### Task 7: Logo, font e colori brand nel PDF

**Files:**
- Modify: `lib/pdf/ReportDocument.tsx`
- Create: `lib/pdf/ReportDocument.test.ts`
- Modify: `package.json` (nuove dipendenze)

**Interfaces:**
- Consumes: `LOGO_BUFFER` da `lib/logo.ts` (Task 6); `ROIInput`, `ROIResult` da `lib/schema.ts`
- Produces: `renderReportPdf(input, risultato): Promise<Buffer>` — firma invariata, consumata da `app/api/lead/route.ts` (nessuna modifica lì necessaria)

- [ ] **Step 1: Installa i pacchetti font**

Run: `npm install @fontsource/inter@5.3.0 @fontsource/lora@5.3.0`
Expected: installati come `dependencies` in `package.json` (servono a runtime,
non solo in sviluppo — il PDF viene generato lato server ad ogni richiesta).

- [ ] **Step 2: Scrivi il test di sanità `lib/pdf/ReportDocument.test.ts`**

```typescript
import { describe, it, expect } from "vitest";
import { renderReportPdf } from "./ReportDocument";
import type { ROIInput, ROIResult } from "../schema";

const input: ROIInput = {
  numeroDipendenti: 5,
  oreSettimanaliRipetitive: 10,
  costoOrarioMedio: 20,
  reparto: "amministrazione",
  percentualeAutomazione: 50,
};

const risultato: ROIResult = {
  oreRisparmiateSettimana: 25,
  oreRisparmiateAnno: 1150,
  risparmioLordoAnnuo: 23000,
  fraseSintesi: "Test",
};

describe("renderReportPdf", () => {
  it("genera un buffer PDF valido con logo e font registrati", async () => {
    const buffer = await renderReportPdf(input, risultato);
    expect(buffer.subarray(0, 4).toString("ascii")).toBe("%PDF");
    expect(buffer.length).toBeGreaterThan(1000);
  });
});
```

- [ ] **Step 3: Esegui il test per verificare che fallisca**

Run: `npm test -- lib/pdf/ReportDocument.test.ts`
Expected: FAIL (il test può anche passare già con l'implementazione attuale
del PDF, dato che `renderReportPdf` esiste già — se PASSA subito, procedi
comunque al passo successivo: il test resta come guardia di regressione utile
per i cambiamenti che segui)

- [ ] **Step 4: Riscrivi `lib/pdf/ReportDocument.tsx`**

```tsx
import { Document, Page, View, Text, Image, Font, StyleSheet, renderToStream } from "@react-pdf/renderer";
import path from "node:path";
import type { ROIInput, ROIResult } from "../schema";
import { LOGO_BUFFER } from "../logo";

const CVA_RED = "#B41B14";
const CVA_INK = "#243238";
const CVA_OFFWHITE = "#EEEFF1";
const CVA_SAGE = "#7A9E99";

const FONT_DIR_INTER = path.join(process.cwd(), "node_modules/@fontsource/inter/files");
const FONT_DIR_LORA = path.join(process.cwd(), "node_modules/@fontsource/lora/files");

Font.register({
  family: "Inter",
  fonts: [
    { src: path.join(FONT_DIR_INTER, "inter-latin-400-normal.woff"), fontWeight: 400 },
    { src: path.join(FONT_DIR_INTER, "inter-latin-700-normal.woff"), fontWeight: 700 },
  ],
});

Font.register({
  family: "Lora",
  fonts: [
    { src: path.join(FONT_DIR_LORA, "lora-latin-400-normal.woff"), fontWeight: 400 },
    { src: path.join(FONT_DIR_LORA, "lora-latin-700-normal.woff"), fontWeight: 700 },
  ],
});

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 12, fontFamily: "Inter", color: CVA_INK },
  logo: { width: 120, marginBottom: 16 },
  title: { fontSize: 20, marginBottom: 4, color: CVA_RED, fontFamily: "Lora", fontWeight: 700 },
  subtitle: { fontSize: 12, marginBottom: 20, color: CVA_SAGE },
  sectionTitle: {
    fontSize: 14,
    marginTop: 16,
    marginBottom: 8,
    color: CVA_RED,
    fontFamily: "Lora",
    fontWeight: 700,
  },
  card: { backgroundColor: CVA_OFFWHITE, padding: 12, borderRadius: 4 },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  label: { color: CVA_INK },
  value: { fontWeight: 700 },
  sintesi: { marginTop: 20, fontSize: 13, lineHeight: 1.4 },
  disclaimer: { marginTop: 30, fontSize: 9, color: CVA_SAGE },
});

const NOMI_REPARTO_LEGGIBILI: Record<ROIInput["reparto"], string> = {
  amministrazione: "Amministrazione",
  vendite: "Vendite/Commerciale",
  assistenza_clienti: "Assistenza clienti",
  it_tecnico: "IT/Tecnico",
  marketing: "Marketing",
  altro: "Altro",
};

function formattaEuro(valore: number): string {
  return `${Math.round(valore).toLocaleString("it-IT")}€`;
}

export function ReportDocument({ input, risultato }: { input: ROIInput; risultato: ROIResult }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Image style={styles.logo} src={{ data: LOGO_BUFFER, format: "jpg" }} />
        <Text style={styles.title}>Report ROI — AI Coworker</Text>
        <Text style={styles.subtitle}>
          Stima di risparmio per {NOMI_REPARTO_LEGGIBILI[input.reparto]}
        </Text>

        <Text style={styles.sectionTitle}>I tuoi dati</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Dipendenti coinvolti</Text>
          <Text style={styles.value}>{input.numeroDipendenti}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Ore settimanali su task ripetitivi (per dipendente)</Text>
          <Text style={styles.value}>{input.oreSettimanaliRipetitive}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Costo orario medio</Text>
          <Text style={styles.value}>{formattaEuro(input.costoOrarioMedio)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Automazione stimata</Text>
          <Text style={styles.value}>{input.percentualeAutomazione}%</Text>
        </View>

        <Text style={styles.sectionTitle}>Risultato stimato</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Ore risparmiate a settimana</Text>
            <Text style={styles.value}>{risultato.oreRisparmiateSettimana.toFixed(1)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Ore risparmiate all'anno</Text>
            <Text style={styles.value}>{risultato.oreRisparmiateAnno.toFixed(0)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Risparmio lordo annuo</Text>
            <Text style={styles.value}>{formattaEuro(risultato.risparmioLordoAnnuo)}</Text>
          </View>
          {risultato.risparmioNettoAnnuo !== undefined && (
            <View style={styles.row}>
              <Text style={styles.label}>Risparmio netto annuo (dopo costo AI)</Text>
              <Text style={styles.value}>{formattaEuro(risultato.risparmioNettoAnnuo)}</Text>
            </View>
          )}
          {risultato.periodoPaybackMesi !== undefined && (
            <View style={styles.row}>
              <Text style={styles.label}>Tempo di rientro dell'investimento</Text>
              <Text style={styles.value}>{risultato.periodoPaybackMesi.toFixed(1)} mesi</Text>
            </View>
          )}
        </View>

        <Text style={styles.sintesi}>{risultato.fraseSintesi}</Text>

        <Text style={styles.disclaimer}>
          Stima indicativa basata sui dati inseriti, non vincolante. Contatta CVA per
          un&apos;analisi personalizzata — www.cvaweb.it
        </Text>
      </Page>
    </Document>
  );
}

export async function renderReportPdf(input: ROIInput, risultato: ROIResult): Promise<Buffer> {
  const stream = await renderToStream(<ReportDocument input={input} risultato={risultato} />);
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}
```

- [ ] **Step 5: Esegui il test per verificare che passi**

Run: `npm test -- lib/pdf/ReportDocument.test.ts`
Expected: PASS

- [ ] **Step 6: Genera un PDF di esempio e controllalo a occhio**

Run: `npm run pdf:esempio`
Expected: crea `.tmp/esempio-report.pdf` — aprilo e verifica: logo CVA in
alto, titoli in un font con grazie (Lora, diverso dal corpo), testo del corpo
in un sans-serif (Inter, diverso da prima), sezione "Risultato stimato"
racchiusa in un box con sfondo grigio chiaro (`#EEEFF1`), sottotitolo e
disclaimer in un verde salvia desaturato (`#7A9E99`), titoli e valori chiave
in rosso CVA (`#B41B14`).

- [ ] **Step 7: Esegui la suite di test completa e la build**

Run: `npm test && npm run build`
Expected: entrambi terminano senza errori (la build in particolare conferma
che i path assoluti verso i font non rompono la generazione delle pagine
statiche)

- [ ] **Step 8: Commit**

```bash
git add lib/pdf/ReportDocument.tsx lib/pdf/ReportDocument.test.ts package.json package-lock.json
git commit -m "Aggiungi logo, font Inter/Lora e colori brand completi al PDF del report"
```

---

### Task 8: Logo inline e tono "voi" nell'email

**Files:**
- Modify: `lib/resend.ts`
- Create: `lib/resend.test.ts`

**Interfaces:**
- Consumes: `LOGO_BUFFER` da `lib/logo.ts` (Task 6); `ROIResult` da `lib/schema.ts`
- Produces: `buildReportEmail(params): { from, to, subject, html, attachments }` (nuovo, pure function, testabile senza rete); `sendReportEmail(params): Promise<void>` — firma invariata, consumata da `app/api/lead/route.ts` (nessuna modifica lì necessaria)

- [ ] **Step 1: Scrivi il test `lib/resend.test.ts`**

```typescript
import { describe, it, expect } from "vitest";
import { buildReportEmail } from "./resend";
import type { ROIResult } from "./schema";

const risultato: ROIResult = {
  oreRisparmiateSettimana: 25,
  oreRisparmiateAnno: 1150,
  risparmioLordoAnnuo: 23000,
  fraseSintesi: "Con l'amministrazione, la tua azienda può liberare circa 25.0 ore/settimana del team.",
};

describe("buildReportEmail", () => {
  it("usa la seconda persona plurale (voi), non il tu", () => {
    const email = buildReportEmail({
      to: "mario@esempio.it",
      nome: "Mario",
      risultato,
      pdfBuffer: Buffer.from("pdf"),
    });
    expect(email.html).toContain("trovate in allegato");
    expect(email.html).toContain("vostri processi");
    expect(email.html).not.toMatch(/\btrovi\b/);
    expect(email.html).not.toMatch(/\btuoi\b/);
  });

  it("allega il logo come immagine inline referenziata via cid", () => {
    const email = buildReportEmail({
      to: "mario@esempio.it",
      nome: null,
      risultato,
      pdfBuffer: Buffer.from("pdf"),
    });
    const logoAttachment = email.attachments.find((a) => a.contentId === "logo-cva");
    expect(logoAttachment).toBeDefined();
    expect(email.html).toContain('src="cid:logo-cva"');
  });

  it("include il link all'informativa privacy esistente", () => {
    const email = buildReportEmail({
      to: "mario@esempio.it",
      nome: null,
      risultato,
      pdfBuffer: Buffer.from("pdf"),
    });
    expect(email.html).toContain("https://www.cvaweb.it/cva_privacy.pdf");
  });

  it("include la CTA calda da brand book", () => {
    const email = buildReportEmail({
      to: "mario@esempio.it",
      nome: null,
      risultato,
      pdfBuffer: Buffer.from("pdf"),
    });
    expect(email.html).toContain("Parliamone insieme");
  });

  it("include l'allegato PDF invariato", () => {
    const email = buildReportEmail({
      to: "mario@esempio.it",
      nome: null,
      risultato,
      pdfBuffer: Buffer.from("pdf-content"),
    });
    const pdfAttachment = email.attachments.find((a) => a.filename === "report-roi-cva.pdf");
    expect(pdfAttachment?.content).toEqual(Buffer.from("pdf-content"));
  });
});
```

- [ ] **Step 2: Esegui il test per verificare che fallisca**

Run: `npm test -- lib/resend.test.ts`
Expected: FAIL — `buildReportEmail` non esiste ancora

- [ ] **Step 3: Riscrivi `lib/resend.ts`**

```typescript
import { Resend } from "resend";
import type { ROIInput, ROIResult } from "./schema";
import { LOGO_BUFFER } from "./logo";

const MITTENTE = "CVA - Calcolatore ROI <noreply@cvatechnology.it>";
const LOGO_CONTENT_ID = "logo-cva";

function getClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY mancante nelle variabili d'ambiente");
  }
  return new Resend(apiKey);
}

export function buildReportEmail(params: {
  to: string;
  nome: string | null;
  risultato: ROIResult;
  pdfBuffer: Buffer;
}) {
  const saluto = params.nome ? `Buongiorno ${params.nome},` : "Buongiorno,";

  return {
    from: MITTENTE,
    to: params.to,
    subject: "Il vostro report ROI con l'AI Coworker",
    html: `
      <p>${saluto}</p>
      <p>In allegato trovate il report con la stima del risparmio che potreste ottenere
      introducendo un AI coworker nei vostri processi.</p>
      <p>${params.risultato.fraseSintesi}</p>
      <p>Parliamone insieme: <a href="https://www.cvaweb.it">contattateci per un confronto</a>.</p>
      <p>A presto,<br/>Il team CVA</p>
      <img src="cid:${LOGO_CONTENT_ID}" alt="CVA - Your technology partner" width="120" />
      <p style="font-size:11px;color:#7A9E99;">
        Avete ricevuto questa email perché avete richiesto questo report tramite il
        Calcolatore ROI di CVA e acconsentito al trattamento dei vostri dati secondo la
        nostra <a href="https://www.cvaweb.it/cva_privacy.pdf">informativa privacy</a>.
      </p>
    `,
    attachments: [
      {
        filename: "report-roi-cva.pdf",
        content: params.pdfBuffer,
      },
      {
        filename: "logo-cva.jpg",
        content: LOGO_BUFFER,
        contentId: LOGO_CONTENT_ID,
      },
    ],
  };
}

export async function sendReportEmail(params: {
  to: string;
  nome: string | null;
  input: ROIInput;
  risultato: ROIResult;
  pdfBuffer: Buffer;
}): Promise<void> {
  const resend = getClient();
  const email = buildReportEmail(params);
  const { error } = await resend.emails.send(email);

  if (error) {
    throw new Error(`Invio email fallito: ${error.message}`);
  }
}
```

Nota: `input` resta nel parametro di `sendReportEmail` per non cambiare la
firma pubblica consumata da `app/api/lead/route.ts` (già non veniva usato nel
corpo della funzione prima di questo task).

- [ ] **Step 4: Esegui il test per verificare che passi**

Run: `npm test -- lib/resend.test.ts`
Expected: PASS (5 test)

- [ ] **Step 5: Esegui la suite di test completa**

Run: `npm test`
Expected: tutti i test passano

- [ ] **Step 6: Invia un'email di test reale e controllala a occhio**

Run: `npm run email:test -- <tua-email>`
Expected: ricevi un'email con logo CVA visibile in fondo al messaggio, testo
in "voi" ("trovate in allegato", "i vostri processi"), CTA "Parliamone
insieme", nota privacy in calce con link a `cva_privacy.pdf`, allegato PDF
presente. Controlla il rendering sia in un client email nel browser (Gmail)
sia, se possibile, in Outlook — il brand book segnala Outlook come pubblico
tipico B2B italiano, e gli allegati inline via `cid:` hanno storicamente
supporto migliore lì rispetto alle immagini base64.

- [ ] **Step 7: Commit**

```bash
git add lib/resend.ts lib/resend.test.ts
git commit -m "Aggiungi logo inline e tono voi coerente col brand book all'email del report"
```

---

### Task 9: Verifica finale e chiusura

**Files:**
- Modify: `README.md`
- Modify: `CLAUDE.md`
- Modify: `memory/progress.md`

**Interfaces:**
- Consumes: nulla
- Produces: repo pronto per il go-live, con documentazione aggiornata

- [ ] **Step 1: Esegui la suite di verifica completa**

Run: `npm test && npx tsc --noEmit && npm run build`
Expected: tutti i comandi terminano senza errori

- [ ] **Step 2: Aggiorna `README.md`**

Nella sezione "Setup da zero", punto 4 ("Configura le variabili d'ambiente"),
aggiungi una nota dopo il blocco delle env var:

```markdown
Il form di cattura lead richiede il consenso esplicito al trattamento dati
(checkbox obbligatoria, collegata all'informativa privacy pubblicata su
`https://www.cvaweb.it/cva_privacy.pdf`) — nessuna configurazione aggiuntiva
necessaria, il link è già nel codice.
```

- [ ] **Step 3: Aggiorna `CLAUDE.md`**

Nella sezione "Schema Dati" → "Lead", aggiungi il campo al tipo `Lead`:

```typescript
type Lead = {
  id: string;
  createdAt: string;
  nome: string | null;
  email: string;
  azienda: string | null;
  input: ROIInput;
  risultato: ROIResult;
  statoInvio: "in_attesa" | "inviato" | "fallito";
  consensoPrivacy: boolean;
};
```

Nella sezione "Regole comportamentali (brand CVA)", correggi/aggiungi la riga
sul tono (il sito usa "tu", le email commerciali usano "voi" — regola reale
del brand book, prima non applicata all'email):

```markdown
- Tono: caldo ma professionale (Caregiver/Saggio/Uomo comune) — "tu" sul
  sito, "voi" nelle email commerciali (regola del brand book, pagina
  "Identità verbale")
```

- [ ] **Step 4: Aggiungi una voce finale a `memory/progress.md`**

```markdown

## 2026-07-24 (consenso privacy e coerenza brand)
- Aggiunto consenso privacy obbligatorio (checkbox + colonna Supabase
  `consenso_privacy`) al flusso di cattura lead, collegato all'informativa
  privacy esistente su `https://www.cvaweb.it/cva_privacy.pdf`.
- PDF del report: aggiunti logo CVA, font Inter/Lora reali (via
  `@fontsource/inter`, `@fontsource/lora`), uso di tutti e 4 i colori brand.
- Email del report: logo CVA allegato come immagine inline (`cid:`), testo
  riscritto in seconda persona plurale ("voi") come richiesto dal brand book
  per le email commerciali, aggiunta CTA "Parliamone insieme" e nota privacy
  in calce.
- `npm test`, `npx tsc --noEmit` e `npm run build` verdi.
- Rischio noto da verificare dopo il deploy su Vercel: se i font
  `@fontsource` non venissero inclusi nel bundle serverless, aggiungere
  `outputFileTracingIncludes` in `next.config.mjs` (vedi Global Constraints
  del piano `docs/superpowers/plans/2026-07-24-privacy-brand-compliance-implementation.md`).
```

- [ ] **Step 5: Commit**

```bash
git add README.md CLAUDE.md memory/progress.md
git commit -m "Aggiorna documentazione dopo consenso privacy e coerenza brand"
```

---

## Self-Review

**Spec coverage:** sezione 2 dello spec (consenso privacy) coperta dai Task
1-5; sezione 3 (PDF) dal Task 7 (+ Task 6 per il logo condiviso); sezione 4
(email) dal Task 8 (+ Task 6); sezione 5 (fuori scope) rispettata — nessuna
modifica a `/admin` per la cancellazione, nessuna nuova informativa, nessun
consenso marketing separato, nessuna modifica al sito pubblico o ai domini.

**Placeholder scan:** nessun "TBD"/"TODO" in nessun task; ogni step ha
codice completo o un comando eseguibile con output atteso. L'unica nota
condizionale (`outputFileTracingIncludes`) è esplicitamente marcata come
azione da eseguire solo se il problema si presenta dopo il deploy, con la
modifica esatta già scritta, non un placeholder.

**Type consistency:** `consensoPrivacy: boolean` è definito una sola volta
in `lib/schema.ts` (Task 2) e riusato identico in `lib/supabase.ts` (Task 3,
sia nel parametro di `createLead` sia nel mapping `rowToLead`), in
`app/api/lead/route.ts` (Task 3) e in `LeadCaptureForm.tsx` (Task 4, via
`LeadCaptureInput` inferito dallo stesso schema). `LOGO_BUFFER` è definito
una sola volta in `lib/logo.ts` (Task 6) e riusato identico in
`ReportDocument.tsx` (Task 7) e `resend.ts` (Task 8). `buildReportEmail` e
`sendReportEmail` mantengono i tipi `ROIResult`/`ROIInput` coerenti con
`lib/schema.ts` in tutto il Task 8.
