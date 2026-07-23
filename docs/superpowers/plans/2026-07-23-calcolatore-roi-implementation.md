# Calcolatore ROI AI Coworker (CVA) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and ship a Next.js single-page ROI calculator for CVA that lets a PMI visitor estimate savings from an AI coworker in real time, optionally email themselves a branded PDF report, and let CVA follow up via a password-protected `/admin` lead list.

**Architecture:** Next.js App Router app with a clear three-layer split: deterministic "Tools" in `lib/` (calculations, schema, Supabase, Resend, PDF, auth), thin "Navigation" in API routes and React components that call the Tools in the right order, and SOPs in `architecture/*.md` documenting each Tool's contract. The lead-capture flow always saves the lead to Supabase **before** attempting PDF generation or email delivery, so a Resend failure never loses a commercial lead.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 (CSS-first config), Supabase (`@supabase/supabase-js`), Resend, `@react-pdf/renderer`, `react-hook-form` + Zod 4, Vitest for unit tests, `tsx` for one-off Node scripts.

## Global Constraints

- Next.js 14+ (App Router), TypeScript, Tailwind CSS, npm as package manager — spec uses the latest verified stable majors (see dependency table below), all confirmed against the real npm registry on 2026-07-23, not assumed from memory.
- Hosting: Vercel (Hobby/free). DB: Supabase (Postgres), **server-only** access via `SUPABASE_SERVICE_ROLE_KEY` — no public RLS policies to configure.
- Email via Resend. Sender must be exactly: `CVA - Calcolatore ROI <noreply@cvaweb.it>`.
- PDF via `@react-pdf/renderer` only (no headless Chromium).
- Form/validation: `react-hook-form` + Zod, **one shared schema** (`lib/schema.ts`) used both client-side (live validation) and server-side (API route) — never trust client input alone.
- Fixed constant in the ROI formula: **46 working weeks/year** (not user-configurable).
- Brand colors (exact hex, from `Loghi e brandbook/Brand book CVA.pdf`): `cva-red #B41B14`, `cva-ink #243238`, `cva-offwhite #EEEFF1`, `cva-sage #7A9E99`.
- Fonts: **Inter** (body) and **Lora** (headings), both via `next/font/google` — the brand book's own suggested alternatives to the non-web-licensable Aptos Narrow/Constantia.
- Tone of voice: "tu" (second person singular) on the site, active voice, short sentences. Warm CTAs only ("Parliamone insieme", "Contattaci per un confronto"). **Never** aggressive/corporate phrasing ("Approfitta subito", "Clicca qui per info", "leader di settore", "a 360 gradi").
- Lead flow invariant: **always** save the lead to Supabase with `stato_invio = "in_attesa"` BEFORE attempting PDF generation or email send. If email/PDF fails, update to `"fallito"` — never lose the lead, never block the user-facing success/partial-success message on it.
- Admin auth: signed httpOnly session cookie (HMAC via Web Crypto API) — no HTTP Basic Auth popup.
- No end-user authentication.
- `.tmp/` is ephemeral and gitignored — used only by verification scripts during development, never read by the running app.

**Verified dependency versions (2026-07-23, confirmed against real npm registry + inspected `.d.ts` files, not assumed):**

| Package | Version | Note |
|---|---|---|
| next | ^16.2.11 | requires React ^19 |
| react / react-dom | ^19.2.8 | |
| tailwindcss | ^4.3.3 | CSS-first config, no `tailwind.config.ts` |
| @tailwindcss/postcss | ^4.3.3 | replaces `tailwindcss` as the PostCSS plugin; autoprefixer no longer needed |
| zod | ^4.4.3 | `.min()/.max()/.positive()/.int()/.email()` still accept a string message as 2nd arg; `z.enum()`, `z.coerce` unchanged from v3 usage |
| react-hook-form | ^7.82.0 | |
| @hookform/resolvers | ^5.4.0 | `zodResolver` from `@hookform/resolvers/zod` works natively with Zod v4 schemas |
| @supabase/supabase-js | ^2.110.8 | client API unchanged |
| resend | ^6.18.0 | `emails.send()` / `domains.list()` return `{ data, error }`; attachments take `Buffer` directly |
| @react-pdf/renderer | ^4.5.1 | **no real `toBuffer()`** — both `pdf(doc).toBuffer()` and `renderToStream(doc)` resolve to `Promise<NodeJS.ReadableStream>`; a real `Buffer` must be built by collecting stream chunks |
| typescript | ^7.0.2 | |
| vitest | ^4.1.10 | |
| tsx | ^4.23.1 | runs `.ts`/`.tsx` scripts directly (probes, PDF/email test scripts) |
| dotenv | ^17.4.2 | loads `.env` in standalone scripts run via `tsx` |

**Critical runtime constraint:** Next.js `middleware.ts` runs on the **Edge Runtime** by default, which does not support Node's `crypto` module (no `crypto.createHmac`, no `crypto.timingSafeEqual`). `lib/auth.ts` therefore signs the admin session cookie using the **Web Crypto API** (`crypto.subtle`), which is available in both the Edge Runtime and Node.js 19+ — this makes the same code work unmodified in `middleware.ts` (edge) and in `app/api/admin-login/route.ts` (node).

---

### Task 1: Memoria di progetto e Costituzione (CLAUDE.md)

**Files:**
- Create: `memory/task_plan.md`
- Create: `memory/findings.md`
- Create: `memory/progress.md`
- Create: `memory/decisions.md`
- Create: `CLAUDE.md`

**Interfaces:**
- Consumes: nothing (first task)
- Produces: nothing code-facing — these are documentation files read by future sessions/agents, not imported by any module

- [ ] **Step 1: Create `memory/task_plan.md`**

```markdown
# Task Plan — Calcolatore ROI AI Coworker (CVA)

## Fasi B.L.A.S.T.

- [x] **Blueprint** — obiettivo, schema dati, stack tecnico definiti in `docs/superpowers/specs/2026-07-23-calcolatore-roi-design.md`
- [ ] **Link** — verifica credenziali Supabase e Resend (probe scripts, Task 6 e Task 8)
- [ ] **Architect** — implementazione Tools (`lib/`), Navigation (`app/api`, componenti), Architecture (`architecture/*.md`)
- [ ] **Stylize** — UI/UX coerente col brand CVA, verifica manuale in browser
- [ ] **Trigger** — deploy su Vercel, documentazione manutenzione in `CLAUDE.md`

## Checklist di implementazione

Vedi `docs/superpowers/plans/2026-07-23-calcolatore-roi-implementation.md` per i task dettagliati (20 task, Fase L come checkpoint bloccante prima della Fase Architect che dipende da servizi esterni).
```

- [ ] **Step 2: Create `memory/findings.md`**

```markdown
# Findings — Calcolatore ROI AI Coworker (CVA)

## Brand book CVA
- Fonte: `Loghi e brandbook/Brand book CVA.pdf`
- Colori ufficiali: Rosso CVA `#B41B14`, Inchiostro `#243238`, Bianco sporco `#EEEFF1`, Salvia `#7A9E99`
- Font indicati nel brand book (Aptos Narrow, Constantia) non liberamente distribuibili per il web — il brand book stesso suggerisce alternative: Inter (body), Lora (titoli). Usate via `next/font/google`.
- Tono di voce: archetipo Caregiver/Saggio/Uomo comune, caldo ma professionale, "tu" sul sito, CTA calde, vietato linguaggio aggressivo/corporate.
- Logo fornito: `Loghi e brandbook/cva.jpeg` (1258×640px, sfondo bianco). Nessuna versione trasparente disponibile — se in futuro CVA fornirà un PNG/SVG trasparente, basta sostituire `public/logo-cva.jpeg`.

## Librerie esterne — versioni verificate (2026-07-23)
Verificate installando i pacchetti reali in una scratchpad e ispezionando i file `.d.ts`, non assunte da conoscenza pregressa:
- Next.js 16.2.11 (richiede React ^19.0.0)
- Tailwind CSS 4.3.3 — setup CSS-first (`@import "tailwindcss"` + blocco `@theme` in `globals.css`), niente più `tailwind.config.js`; plugin PostCSS dedicato `@tailwindcss/postcss` (autoprefixer non più necessario, la prefissazione è gestita internamente da Lightning CSS)
- Zod 4.4.3 — `.min()/.max()/.positive()/.int()/.email()` accettano ancora un messaggio stringa come secondo argomento; `z.coerce`, `z.enum()` invariati rispetto alla sintassi v3
- @hookform/resolvers 5.4.0 — `zodResolver` da `@hookform/resolvers/zod` supporta schemi Zod v4 nativamente (overload dedicato)
- resend 6.18.0 — `resend.emails.send({...})` e `resend.domains.list()` restituiscono `{ data, error }`; `attachments: [{ filename, content: Buffer }]`; `Domain` ha i campi `name` e `status`
- @react-pdf/renderer 4.5.1 — **non esiste un metodo che restituisca un vero `Buffer`**: sia `pdf(doc).toBuffer()` sia `renderToStream(doc)` restituiscono `Promise<NodeJS.ReadableStream>`. Il Buffer va costruito raccogliendo i chunk dello stream a mano.
- @supabase/supabase-js 2.110.8 — API client invariata rispetto alle versioni precedenti

## Vincolo critico: Edge Runtime nel middleware
Il middleware Next.js (`middleware.ts`) gira di default su **Edge Runtime**, che non supporta il modulo Node `crypto` (niente `crypto.createHmac`, niente `crypto.timingSafeEqual`). La firma del cookie di sessione admin usa quindi la **Web Crypto API** (`crypto.subtle`), disponibile sia in Edge Runtime sia in Node.js 19+, così `lib/auth.ts` funziona identico in `middleware.ts` (edge) e nelle API routes (node).
```

- [ ] **Step 3: Create `memory/decisions.md`**

```markdown
# Decisions — Calcolatore ROI AI Coworker (CVA)

## Database: Supabase (non Vercel Postgres)
**Perché:** nessuna preferenza specifica per l'ecosistema Vercel; Supabase offre un free tier più generoso senza limite di ore di compute. **Come applicarlo:** accesso solo server-side con `SUPABASE_SERVICE_ROLE_KEY`, nessuna policy RLS pubblica da gestire.

## Mittente email: dominio verificato cvaweb.it (non onboarding@resend.dev)
**Perché:** più professionale e credibile per un cliente PMI; accesso al DNS del dominio CVA disponibile. **Come applicarlo:** il probe Resend (Task 8) verifica lo stato del dominio ma non blocca lo sviluppo — la verifica DNS può richiedere fino a 72 ore ed è un gate solo per il go-live, non per scrivere codice.

## Flusso lead: salva prima, invia dopo (non tutto-o-niente)
**Perché:** un lead commerciale non deve mai andare perso per un errore transitorio di Resend. **Come applicarlo:** `app/api/lead/route.ts` salva il lead con `stato_invio="in_attesa"` PRIMA di generare il PDF o inviare l'email; se l'invio fallisce, il lead resta comunque salvato con `stato_invio="fallito"` e visibile in `/admin`.

## Validazione: react-hook-form + Zod condiviso (non useState manuale)
**Perché:** un unico schema Zod (`lib/schema.ts`) evita la duplicazione della logica di validazione tra client e server (principio Data-First). **Come applicarlo:** lo stesso `roiInputSchema` viene usato sia in `RoiForm.tsx` (via `zodResolver`) sia in `app/api/lead/route.ts` (validazione server-side, mai fidarsi dell'input client).

## Auth admin: cookie di sessione firmato (non HTTP Basic Auth)
**Perché:** login con pagina in stile brand, logout pulito, nessun popup nativo del browser. **Come applicarlo:** `lib/auth.ts` firma un token con HMAC-SHA256 via Web Crypto API (compatibile sia con l'Edge Runtime del middleware sia con Node delle API routes).

## Cartelle Tools: `lib/` (non `/execution/` letterale)
**Perché:** rispettare le convenzioni standard di Next.js/Vercel evita frizioni con tooling, import automatici e futuri sviluppatori. **Come applicarlo:** la mappatura concettuale ai livelli A.N.T. del protocollo System Pilot resta documentata in `CLAUDE.md`, ma i file vivono nelle cartelle standard (`lib/`, `app/`, `components/`).

## Versioni delle dipendenze: ultime stabili verificate (non versioni "note" a memoria)
**Perché:** a luglio 2026 le versioni correnti (Next 16, Tailwind 4, Zod 4, React 19) sono significativamente più recenti di quelle assunte inizialmente; usarle "a memoria" avrebbe prodotto codice con API sbagliate (es. un `renderToBuffer` che non esiste, un `tailwind.config.ts` che Tailwind v4 non richiede più). **Come applicarlo:** ogni versione e firma di funzione citata nel piano di implementazione è stata verificata installando il pacchetto reale e ispezionando i suoi tipi TypeScript.
```

- [ ] **Step 4: Create `memory/progress.md`**

```markdown
# Progress — Calcolatore ROI AI Coworker (CVA)

## 2026-07-23
- Sessione di brainstorming completata con l'utente: design approvato, vedi `docs/superpowers/specs/2026-07-23-calcolatore-roi-design.md`.
- Repository Git inizializzato in locale.
- Ricerca tecnica completata: versioni reali delle dipendenze verificate via registry npm e ispezione dei file `.d.ts` (vedi `findings.md`).
- Piano di implementazione scritto in `docs/superpowers/plans/2026-07-23-calcolatore-roi-implementation.md`.
- **Fase L non ancora eseguita**: nessun progetto Supabase o account Resend creato finora. I probe (Task 6 e Task 8 del piano) devono essere eseguiti ed essere verdi prima di scrivere `lib/supabase.ts` e `lib/resend.ts`.
```

- [ ] **Step 5: Create `CLAUDE.md`**

```markdown
# CLAUDE.md — Costituzione del Progetto

## Calcolatore ROI AI Coworker (CVA)

Web app Next.js a pagina singola che stima il risparmio (ore/€) ottenibile da una PMI
introducendo un AI coworker, con cattura lead opzionale (PDF via email) e area admin
per CVA. Design completo: `docs/superpowers/specs/2026-07-23-calcolatore-roi-design.md`.
Piano di implementazione: `docs/superpowers/plans/2026-07-23-calcolatore-roi-implementation.md`.

## Schema Dati

### Input (form cliente)

```typescript
type ROIInput = {
  numeroDipendenti: number;         // intero, >= 1
  oreSettimanaliRipetitive: number; // decimale, > 0
  costoOrarioMedio: number;         // decimale, > 0 (€/ora)
  reparto: "amministrazione" | "vendite" | "assistenza_clienti" | "it_tecnico" | "marketing" | "altro";
  percentualeAutomazione: number;   // 20-80, default 50
  costoMensileAI?: number;          // decimale, >= 0, opzionale
};
```

### Output (calcolato, mai la fonte di verità)

```typescript
type ROIResult = {
  oreRisparmiateSettimana: number;
  oreRisparmiateAnno: number;
  risparmioLordoAnnuo: number;
  costoAiAnnuo?: number;
  risparmioNettoAnnuo?: number;
  periodoPaybackMesi?: number;
  fraseSintesi: string;
};
```

### Formule (46 settimane lavorative/anno, costante fissa)

```
oreRisparmiateSettimana = numeroDipendenti × oreSettimanaliRipetitive × (percentualeAutomazione / 100)
oreRisparmiateAnno = oreRisparmiateSettimana × 46
risparmioLordoAnnuo = oreRisparmiateAnno × costoOrarioMedio
costoAiAnnuo = costoMensileAI × 12                          (se costoMensileAI presente)
risparmioNettoAnnuo = risparmioLordoAnnuo - costoAiAnnuo    (se costoMensileAI presente)
periodoPaybackMesi = costoMensileAI / (risparmioLordoAnnuo / 12)  (solo se risparmio mensile > costoMensileAI)
```

### Lead (tabella `leads` in Supabase)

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
};
```

## Regole comportamentali (brand CVA)

Fonte: `Loghi e brandbook/Brand book CVA.pdf`.

- Colori: `cva-red #B41B14`, `cva-ink #243238`, `cva-offwhite #EEEFF1`, `cva-sage #7A9E99`
- Font: Inter (body), Lora (titoli) — alternative del brand book ad Aptos Narrow/Constantia
- Tono: caldo ma professionale (Caregiver/Saggio/Uomo comune), "tu" sul sito, forma attiva, frasi brevi
- CTA corrette: "Parliamone insieme", "Contattaci per un confronto"
- CTA vietate: "Approfitta subito", "Clicca qui per info", "leader di settore", "a 360 gradi"

## Invarianti architetturali

1. **Data-First**: `lib/schema.ts` è l'unica fonte di verità per la forma dei dati; validazione client e server usano lo stesso schema Zod.
2. **Lead mai perso**: il lead viene salvato su Supabase (`stato_invio = "in_attesa"`) PRIMA di generare il PDF o inviare l'email. Se l'invio fallisce, il lead resta con `stato_invio = "fallito"`, mai cancellato.
3. **Calcolo ricalcolato server-side**: l'API route non si fida mai del `ROIResult` calcolato dal client, lo ricalcola sempre da `ROIInput` con `lib/calculations.ts`.
4. **Nessuna RLS pubblica**: l'unico accesso a Supabase passa dalle API routes con la service role key.
5. **Admin protetto da cookie firmato**, mai da HTTP Basic Auth.

## Mappatura A.N.T. → struttura Next.js

- **Tools (T)** → `lib/` — `calculations.ts`, `schema.ts`, `supabase.ts`, `resend.ts`, `pdf/ReportDocument.tsx`, `auth.ts`
- **Navigation (N)** → `app/api/*/route.ts` (orchestrazione) + componenti React (stato UI)
- **Architecture (A)** → `architecture/*.md` — una SOP per ciascun Tool

## Manutenzione e Trigger

- **Deploy**: Vercel (Hobby), repo GitHub collegato. Env vars richieste: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`.
- **Go-live gate**: il dominio `cvaweb.it` deve risultare `verified` su Resend (`npm run probe:resend`) prima di affidarsi al mittente `noreply@cvaweb.it` in produzione.
- **Stato attuale**:
  - [ ] Progetto Supabase creato e migration eseguita
  - [ ] Account Resend creato, dominio `cvaweb.it` aggiunto
  - [ ] Dominio `cvaweb.it` verificato su Resend (go-live gate)
  - [ ] Deploy su Vercel completato
- **Self-annealing**: quando un bug emerge in produzione, analizza l'errore reale (log Vercel/Supabase/Resend), applica il fix nel Tool interessato in `lib/`, aggiungi un test che lo copre, poi aggiorna la SOP corrispondente in `architecture/*.md` con la lezione imparata.
```

- [ ] **Step 6: Commit**

```bash
git add memory/task_plan.md memory/findings.md memory/decisions.md memory/progress.md CLAUDE.md
git commit -m "Inizializza memoria di progetto e Costituzione (CLAUDE.md)"
```

---

### Task 2: Scaffold Next.js + Tailwind v4 + font brand + dipendenze

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.mjs`
- Create: `postcss.config.mjs`
- Create: `.gitignore`
- Create: `.env.example`
- Create: `app/globals.css`
- Create: `app/layout.tsx`
- Create: `app/page.tsx` (placeholder, replaced in Task 18)
- Create: `public/logo-cva.jpeg` (copy from `Loghi e brandbook/cva.jpeg`)
- Create: `vitest.config.ts`

**Interfaces:**
- Consumes: nothing
- Produces: working Next.js dev/build pipeline; Tailwind utilities `bg-cva-red`, `text-cva-ink`, `bg-cva-offwhite`, `text-cva-sage`, `font-sans` (Inter), `font-serif` (Lora); `npm test` (vitest) wired up for later tasks

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "calcolatore-roi-cva",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "probe:supabase": "tsx scripts/probe-supabase.ts",
    "probe:resend": "tsx scripts/probe-resend.ts",
    "pdf:esempio": "tsx scripts/genera-pdf-esempio.ts",
    "email:test": "tsx scripts/invia-email-test.ts"
  },
  "dependencies": {
    "next": "^16.2.11",
    "react": "^19.2.8",
    "react-dom": "^19.2.8",
    "zod": "^4.4.3",
    "react-hook-form": "^7.82.0",
    "@hookform/resolvers": "^5.4.0",
    "@supabase/supabase-js": "^2.110.8",
    "resend": "^6.18.0",
    "@react-pdf/renderer": "^4.5.1"
  },
  "devDependencies": {
    "typescript": "^7.0.2",
    "@types/node": "^26.1.1",
    "@types/react": "^19.2.17",
    "@types/react-dom": "^19.2.3",
    "tailwindcss": "^4.3.3",
    "@tailwindcss/postcss": "^4.3.3",
    "postcss": "^8.5.22",
    "vitest": "^4.1.10",
    "tsx": "^4.23.1",
    "dotenv": "^17.4.2"
  }
}
```

- [ ] **Step 2: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3: Write `next.config.mjs`**

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {};

export default nextConfig;
```

- [ ] **Step 4: Write `postcss.config.mjs`**

```javascript
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

- [ ] **Step 5: Write `.gitignore`**

```
node_modules/
.next/
.env
.env.local
.tmp/
*.tsbuildinfo
next-env.d.ts
```

- [ ] **Step 6: Write `.env.example`**

```
# Supabase (Fase L - vedi memory/progress.md per lo stato della verifica)
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=

# Resend
RESEND_API_KEY=

# Area admin
ADMIN_PASSWORD=
ADMIN_SESSION_SECRET=
```

- [ ] **Step 7: Write `app/globals.css`** (Tailwind v4 CSS-first config with CVA brand theme)

```css
@import "tailwindcss";

@theme {
  --color-cva-red: #B41B14;
  --color-cva-ink: #243238;
  --color-cva-offwhite: #EEEFF1;
  --color-cva-sage: #7A9E99;
  --font-sans: var(--font-inter);
  --font-serif: var(--font-lora);
}
```

- [ ] **Step 8: Write `app/layout.tsx`** (loads Inter + Lora, per brand book alternatives)

```tsx
import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const lora = Lora({ subsets: ["latin"], variable: "--font-lora" });

export const metadata: Metadata = {
  title: "Calcolatore ROI AI Coworker | CVA",
  description:
    "Scopri quanto puoi risparmiare introducendo un AI coworker nei tuoi processi aziendali.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body className={`${inter.variable} ${lora.variable} font-sans bg-white text-cva-ink`}>
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 9: Write a placeholder `app/page.tsx`** (verifies brand colors render; replaced in Task 18)

```tsx
export default function HomePage() {
  return (
    <main className="p-10">
      <div className="rounded-md bg-cva-red p-4 text-white">
        Scaffold OK — colori e font brand configurati.
      </div>
    </main>
  );
}
```

- [ ] **Step 10: Write `vitest.config.ts`**

```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
  },
});
```

- [ ] **Step 11: Copy the CVA logo into `public/`**

```bash
mkdir -p public
cp "Loghi e brandbook/cva.jpeg" public/logo-cva.jpeg
```

- [ ] **Step 12: Install dependencies**

Run: `npm install`
Expected: installs without errors, creates `package-lock.json`.

- [ ] **Step 13: Verify the build**

Run: `npm run build`
Expected: build succeeds (`✓ Compiled successfully`).

- [ ] **Step 14: Verify brand styling in the dev server**

Run: `npm run dev`, open `http://localhost:3000` in a browser.
Expected: a red (`#B41B14`) box with white text reading "Scaffold OK — colori e font brand configurati." — confirms the `@theme` colors and fonts are wired correctly. Stop the dev server after checking.

- [ ] **Step 15: Commit**

```bash
git add package.json package-lock.json tsconfig.json next.config.mjs postcss.config.mjs .gitignore .env.example app/globals.css app/layout.tsx app/page.tsx public/logo-cva.jpeg vitest.config.ts
git commit -m "Scaffold Next.js 16 con Tailwind v4 e identita visiva CVA"
```

---

### Task 3: Schema Zod condiviso (lib/schema.ts)

**Files:**
- Create: `lib/schema.ts`
- Test: `lib/schema.test.ts`

**Interfaces:**
- Consumes: `zod` (installed in Task 2)
- Produces: `REPARTI` (readonly string tuple), `roiInputSchema` (ZodObject), `type ROIInput`, `leadCaptureSchema` (ZodObject), `type LeadCaptureInput`, `roiResultSchema` (ZodObject), `type ROIResult`, `leadRowSchema` (ZodObject), `type Lead` — all consumed by Tasks 4, 9-18

- [ ] **Step 1: Write the failing test `lib/schema.test.ts`**

```typescript
import { describe, it, expect } from "vitest";
import { roiInputSchema, leadCaptureSchema } from "./schema";

describe("roiInputSchema", () => {
  const validInput = {
    numeroDipendenti: 5,
    oreSettimanaliRipetitive: 10,
    costoOrarioMedio: 20,
    reparto: "amministrazione",
    percentualeAutomazione: 50,
  };

  it("accepts a valid input without the optional costoMensileAI", () => {
    const result = roiInputSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("accepts a valid input with costoMensileAI", () => {
    const result = roiInputSchema.safeParse({ ...validInput, costoMensileAI: 300 });
    expect(result.success).toBe(true);
  });

  it("rejects numeroDipendenti below 1", () => {
    const result = roiInputSchema.safeParse({ ...validInput, numeroDipendenti: 0 });
    expect(result.success).toBe(false);
  });

  it("rejects percentualeAutomazione outside 20-80", () => {
    const result = roiInputSchema.safeParse({ ...validInput, percentualeAutomazione: 90 });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown reparto", () => {
    const result = roiInputSchema.safeParse({ ...validInput, reparto: "sconosciuto" });
    expect(result.success).toBe(false);
  });

  it("coerces numeric strings from form inputs", () => {
    const result = roiInputSchema.safeParse({ ...validInput, numeroDipendenti: "5" });
    expect(result.success).toBe(true);
  });
});

describe("leadCaptureSchema", () => {
  it("accepts an email-only submission", () => {
    const result = leadCaptureSchema.safeParse({ email: "mario@esempio.it" });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid email", () => {
    const result = leadCaptureSchema.safeParse({ email: "non-valida" });
    expect(result.success).toBe(false);
  });

  it("rejects a missing email", () => {
    const result = leadCaptureSchema.safeParse({ nome: "Mario" });
    expect(result.success).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- lib/schema.test.ts`
Expected: FAIL — `Cannot find module './schema'`

- [ ] **Step 3: Write `lib/schema.ts`**

```typescript
import { z } from "zod";

export const REPARTI = [
  "amministrazione",
  "vendite",
  "assistenza_clienti",
  "it_tecnico",
  "marketing",
  "altro",
] as const;

export const roiInputSchema = z.object({
  numeroDipendenti: z.coerce.number().int().min(1, "Deve essere almeno 1"),
  oreSettimanaliRipetitive: z.coerce.number().positive("Deve essere maggiore di 0"),
  costoOrarioMedio: z.coerce.number().positive("Deve essere maggiore di 0"),
  reparto: z.enum(REPARTI),
  percentualeAutomazione: z.coerce.number().min(20).max(80),
  costoMensileAI: z.coerce.number().min(0).optional(),
});

export type ROIInput = z.infer<typeof roiInputSchema>;

export const leadCaptureSchema = z.object({
  nome: z.string().trim().max(200).optional().or(z.literal("")),
  email: z.string().trim().email("Inserisci un'email valida"),
  azienda: z.string().trim().max(200).optional().or(z.literal("")),
});

export type LeadCaptureInput = z.infer<typeof leadCaptureSchema>;

export const roiResultSchema = z.object({
  oreRisparmiateSettimana: z.number(),
  oreRisparmiateAnno: z.number(),
  risparmioLordoAnnuo: z.number(),
  costoAiAnnuo: z.number().optional(),
  risparmioNettoAnnuo: z.number().optional(),
  periodoPaybackMesi: z.number().optional(),
  fraseSintesi: z.string(),
});

export type ROIResult = z.infer<typeof roiResultSchema>;

export const leadRowSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  nome: z.string().nullable(),
  email: z.string(),
  azienda: z.string().nullable(),
  input: roiInputSchema,
  risultato: roiResultSchema,
  statoInvio: z.enum(["in_attesa", "inviato", "fallito"]),
});

export type Lead = z.infer<typeof leadRowSchema>;
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- lib/schema.test.ts`
Expected: PASS (10 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/schema.ts lib/schema.test.ts
git commit -m "Aggiungi schema Zod condiviso per input, output e lead"
```

---

### Task 4: Calcolo ROI puro (lib/calculations.ts)

**Files:**
- Create: `lib/calculations.ts`
- Test: `lib/calculations.test.ts`

**Interfaces:**
- Consumes: `ROIInput`, `ROIResult` from `lib/schema.ts` (Task 3)
- Produces: `calculateROI(input: ROIInput): ROIResult` — consumed by `app/api/lead/route.ts` (Task 15) and `components/ResultCard.tsx` (Task 17)

- [ ] **Step 1: Write the failing test `lib/calculations.test.ts`**

```typescript
import { describe, it, expect } from "vitest";
import { calculateROI } from "./calculations";
import type { ROIInput } from "./schema";

const baseInput: ROIInput = {
  numeroDipendenti: 5,
  oreSettimanaliRipetitive: 10,
  costoOrarioMedio: 20,
  reparto: "amministrazione",
  percentualeAutomazione: 50,
};

describe("calculateROI", () => {
  it("calcola ore e risparmio lordo senza costo AI", () => {
    const result = calculateROI(baseInput);
    expect(result.oreRisparmiateSettimana).toBeCloseTo(25); // 5*10*0.5
    expect(result.oreRisparmiateAnno).toBeCloseTo(1150); // 25*46
    expect(result.risparmioLordoAnnuo).toBeCloseTo(23000); // 1150*20
    expect(result.costoAiAnnuo).toBeUndefined();
    expect(result.risparmioNettoAnnuo).toBeUndefined();
    expect(result.periodoPaybackMesi).toBeUndefined();
  });

  it("calcola risparmio netto e payback quando e presente il costo AI", () => {
    const result = calculateROI({ ...baseInput, costoMensileAI: 500 });
    expect(result.costoAiAnnuo).toBeCloseTo(6000);
    expect(result.risparmioNettoAnnuo).toBeCloseTo(17000); // 23000-6000
    // risparmio mensile = 23000/12 = 1916.67, payback = 500/1916.67
    expect(result.periodoPaybackMesi).toBeCloseTo(0.2609, 3);
  });

  it("non calcola il payback se il costo AI supera il risparmio mensile", () => {
    const result = calculateROI({ ...baseInput, costoMensileAI: 5000 });
    expect(result.periodoPaybackMesi).toBeUndefined();
  });

  it("include il nome del reparto nella frase di sintesi", () => {
    const result = calculateROI({ ...baseInput, reparto: "vendite" });
    expect(result.fraseSintesi).toContain("il reparto vendite");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- lib/calculations.test.ts`
Expected: FAIL — `Cannot find module './calculations'`

- [ ] **Step 3: Write `lib/calculations.ts`**

```typescript
import type { ROIInput, ROIResult } from "./schema";

const SETTIMANE_LAVORATIVE_ANNO = 46;

const NOMI_REPARTO: Record<ROIInput["reparto"], string> = {
  amministrazione: "l'amministrazione",
  vendite: "il reparto vendite",
  assistenza_clienti: "l'assistenza clienti",
  it_tecnico: "il reparto IT/tecnico",
  marketing: "il marketing",
  altro: "il tuo team",
};

export function calculateROI(input: ROIInput): ROIResult {
  const oreRisparmiateSettimana =
    input.numeroDipendenti *
    input.oreSettimanaliRipetitive *
    (input.percentualeAutomazione / 100);

  const oreRisparmiateAnno = oreRisparmiateSettimana * SETTIMANE_LAVORATIVE_ANNO;
  const risparmioLordoAnnuo = oreRisparmiateAnno * input.costoOrarioMedio;

  let costoAiAnnuo: number | undefined;
  let risparmioNettoAnnuo: number | undefined;
  let periodoPaybackMesi: number | undefined;

  if (input.costoMensileAI !== undefined && input.costoMensileAI > 0) {
    costoAiAnnuo = input.costoMensileAI * 12;
    risparmioNettoAnnuo = risparmioLordoAnnuo - costoAiAnnuo;
    const risparmioMensile = risparmioLordoAnnuo / 12;
    if (risparmioMensile > input.costoMensileAI) {
      periodoPaybackMesi = input.costoMensileAI / risparmioMensile;
    }
  }

  const nomeReparto = NOMI_REPARTO[input.reparto];
  const fraseSintesi = `Con ${nomeReparto}, la tua azienda puo liberare circa ${oreRisparmiateSettimana.toFixed(
    1
  )} ore/settimana del team, per un risparmio stimato di ${Math.round(
    risparmioLordoAnnuo
  ).toLocaleString("it-IT")}€ l'anno.`;

  return {
    oreRisparmiateSettimana,
    oreRisparmiateAnno,
    risparmioLordoAnnuo,
    costoAiAnnuo,
    risparmioNettoAnnuo,
    periodoPaybackMesi,
    fraseSintesi,
  };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- lib/calculations.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/calculations.ts lib/calculations.test.ts
git commit -m "Aggiungi calcolo ROI puro con test"
```

---

### Task 5: Setup progetto Supabase e migration (checkpoint utente)

**Files:**
- Create: `supabase/migrations/001_create_leads.sql`
- Create/modify: `.env` (not committed)

**Interfaces:**
- Consumes: nothing
- Produces: a live Supabase project with a `leads` table matching `Lead`/`ROIInput`/`ROIResult` from `lib/schema.ts`; `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` values available in `.env` for Task 6 and Task 10

- [ ] **Step 1: Write the migration `supabase/migrations/001_create_leads.sql`**

```sql
create extension if not exists pgcrypto;

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nome text,
  email text not null,
  azienda text,
  input jsonb not null,
  risultato jsonb not null,
  stato_invio text not null default 'in_attesa'
    check (stato_invio in ('in_attesa', 'inviato', 'fallito'))
);

create index if not exists leads_created_at_idx on leads (created_at desc);
```

- [ ] **Step 2: Ask the user to create the Supabase project (if not already done)**

Chiedi all'utente di:
1. Andare su https://supabase.com e creare un account/progetto gratuito (se non già fatto)
2. Aprire l'**SQL Editor** del progetto, incollare il contenuto di `supabase/migrations/001_create_leads.sql` ed eseguirlo
3. Andare in **Project Settings → API** e copiare il **Project URL** e la **service_role key** (non la `anon` key)

- [ ] **Step 3: Write `.env` with the values provided by the user**

```
SUPABASE_URL=<url fornito dall'utente>
SUPABASE_SERVICE_ROLE_KEY=<service role key fornita dall'utente>
RESEND_API_KEY=
ADMIN_PASSWORD=
ADMIN_SESSION_SECRET=
```

`.env` è già in `.gitignore` (Task 2) — non va committato.

- [ ] **Step 4: Commit the migration file only**

```bash
git add supabase/migrations/001_create_leads.sql
git commit -m "Aggiungi migration Supabase per la tabella leads"
```

---

### Task 6: Probe di connettivita Supabase (Fase L)

**Files:**
- Create: `scripts/probe-supabase.ts`

**Interfaces:**
- Consumes: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` from `.env` (Task 5); `@supabase/supabase-js`
- Produces: a verified-green connectivity check — **STOP and fix Task 5 if this fails**, do not proceed to Task 10

- [ ] **Step 1: Write `scripts/probe-supabase.ts`**

```typescript
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.error("Mancano SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY nel file .env");
    process.exit(1);
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { error, count } = await supabase
    .from("leads")
    .select("*", { count: "exact", head: true });

  if (error) {
    console.error("Connessione a Supabase fallita o tabella 'leads' non trovata:");
    console.error(error.message);
    process.exit(1);
  }

  console.log(`OK - Supabase raggiungibile. Righe attuali in 'leads': ${count ?? 0}`);
}

main();
```

- [ ] **Step 2: Run the probe**

Run: `npm run probe:supabase`
Expected: `OK - Supabase raggiungibile. Righe attuali in 'leads': 0`

If it fails: **STOP.** Do not proceed to Task 10 or any task that imports `lib/supabase.ts`. Re-check the Project URL/service_role key from Task 5, confirm the migration ran successfully in the Supabase SQL Editor, and re-run the probe until it's green. Update `memory/progress.md` with the outcome (success or the specific error) before continuing.

- [ ] **Step 3: Commit**

```bash
git add scripts/probe-supabase.ts
git commit -m "Aggiungi probe di connettivita Supabase (Fase L)"
```

---

### Task 7: Setup account Resend e dominio cvaweb.it (checkpoint utente)

**Files:**
- Modify: `.env`

**Interfaces:**
- Consumes: nothing
- Produces: `RESEND_API_KEY` available in `.env` for Task 8 and Task 12; a domain entry for `cvaweb.it` added to the Resend dashboard (verification can complete later, up to 72h — it's a go-live gate, not a coding blocker)

- [ ] **Step 1: Ask the user to set up Resend (if not already done)**

Chiedi all'utente di:
1. Creare un account gratuito su https://resend.com (se non già fatto)
2. Andare in **Domains** e aggiungere il dominio `cvaweb.it`, seguendo le istruzioni per i record DNS (di solito DKIM/SPF via record TXT) — la propagazione DNS può richiedere fino a 72 ore, non blocca lo sviluppo del codice
3. Andare in **API Keys** e creare/copiare una API key

- [ ] **Step 2: Write the API key into `.env`**

```
SUPABASE_URL=<invariato>
SUPABASE_SERVICE_ROLE_KEY=<invariato>
RESEND_API_KEY=<api key fornita dall'utente>
ADMIN_PASSWORD=
ADMIN_SESSION_SECRET=
```

Nessun commit in questo task — `.env` non è tracciato da git.

---

### Task 8: Probe di connettivita Resend (Fase L)

**Files:**
- Create: `scripts/probe-resend.ts`

**Interfaces:**
- Consumes: `RESEND_API_KEY` from `.env` (Task 7); `resend`
- Produces: a verified-green API key check — **STOP and fix Task 7 if this fails**, do not proceed to Task 12. The domain verification warning is informational only (go-live gate, not a coding blocker).

- [ ] **Step 1: Write `scripts/probe-resend.ts`**

```typescript
import "dotenv/config";
import { Resend } from "resend";

async function main() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("Manca RESEND_API_KEY nel file .env");
    process.exit(1);
  }

  const resend = new Resend(apiKey);
  const { data, error } = await resend.domains.list();

  if (error) {
    console.error("API key Resend non valida o richiesta fallita:");
    console.error(error.message);
    process.exit(1);
  }

  console.log("OK - API key Resend valida.");
  const domains = data?.data ?? [];
  const cvaDomain = domains.find((d) => d.name === "cvaweb.it");

  if (!cvaDomain) {
    console.warn(
      "ATTENZIONE: dominio 'cvaweb.it' non ancora aggiunto su Resend. Aggiungilo dal pannello Resend prima del go-live."
    );
  } else {
    console.log(`Stato dominio cvaweb.it su Resend: ${cvaDomain.status}`);
    if (cvaDomain.status !== "verified") {
      console.warn(
        "ATTENZIONE: il dominio non e ancora verificato. Fino ad allora le email potrebbero non partire correttamente con il mittente noreply@cvaweb.it."
      );
    }
  }
}

main();
```

- [ ] **Step 2: Run the probe**

Run: `npm run probe:resend`
Expected: `OK - API key Resend valida.` plus a status line or warning about the `cvaweb.it` domain.

If the API key check fails (not just the domain warning): **STOP.** Do not proceed to Task 12. Re-check the API key from Task 7 and re-run until the API key line prints `OK`. The domain-not-verified warning does NOT block proceeding — note it in `memory/progress.md` as a pending go-live item and continue.

- [ ] **Step 3: Commit**

```bash
git add scripts/probe-resend.ts
git commit -m "Aggiungi probe di connettivita Resend (Fase L)"
```

---

### Task 9: Autenticazione admin (lib/auth.ts)

**Files:**
- Create: `lib/auth.ts`
- Test: `lib/auth.test.ts`

**Interfaces:**
- Consumes: Web Crypto API (`crypto.subtle`, global — no import needed, works in both Edge Runtime and Node.js)
- Produces: `ADMIN_SESSION_COOKIE: string`, `checkAdminPassword(password: string, expected: string): boolean`, `createSessionToken(secret: string): Promise<string>`, `verifySessionToken(token: string | undefined, secret: string): Promise<boolean>` — consumed by `middleware.ts` and `app/api/admin-login/route.ts` (Task 13)

- [ ] **Step 1: Write the failing test `lib/auth.test.ts`**

```typescript
import { describe, it, expect } from "vitest";
import { checkAdminPassword, createSessionToken, verifySessionToken } from "./auth";

describe("checkAdminPassword", () => {
  it("returns true for matching password", () => {
    expect(checkAdminPassword("segreta123", "segreta123")).toBe(true);
  });

  it("returns false for wrong password", () => {
    expect(checkAdminPassword("sbagliata", "segreta123")).toBe(false);
  });
});

describe("session token", () => {
  it("creates a token that verifies successfully", async () => {
    const token = await createSessionToken("test-secret");
    expect(await verifySessionToken(token, "test-secret")).toBe(true);
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await createSessionToken("test-secret");
    expect(await verifySessionToken(token, "other-secret")).toBe(false);
  });

  it("rejects a tampered token", async () => {
    const token = await createSessionToken("test-secret");
    const tampered = token.slice(0, -1) + (token.endsWith("0") ? "1" : "0");
    expect(await verifySessionToken(tampered, "test-secret")).toBe(false);
  });

  it("rejects an expired token", async () => {
    const expiredPayload = `${Date.now() - 1000}`;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode("test-secret"),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sigBuffer = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(expiredPayload));
    const sigHex = Array.from(new Uint8Array(sigBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    expect(await verifySessionToken(`${expiredPayload}.${sigHex}`, "test-secret")).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- lib/auth.test.ts`
Expected: FAIL — `Cannot find module './auth'`

- [ ] **Step 3: Write `lib/auth.ts`**

```typescript
const COOKIE_NAME = "cva_admin_session";
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000; // 8 ore

export const ADMIN_SESSION_COOKIE = COOKIE_NAME;

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const keyData = new TextEncoder().encode(secret);
  return crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export function checkAdminPassword(password: string, expected: string): boolean {
  return timingSafeEqualString(password, expected);
}

export async function createSessionToken(secret: string): Promise<string> {
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  const payload = `${expiresAt}`;
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return `${payload}.${toHex(signature)}`;
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string
): Promise<boolean> {
  if (!token) return false;
  const [payload, signatureHex] = token.split(".");
  if (!payload || !signatureHex) return false;

  const key = await importHmacKey(secret);
  const expectedSignature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  const expectedHex = toHex(expectedSignature);

  if (!timingSafeEqualString(signatureHex, expectedHex)) return false;

  const expiresAt = Number(payload);
  return Number.isFinite(expiresAt) && Date.now() < expiresAt;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- lib/auth.test.ts`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/auth.ts lib/auth.test.ts
git commit -m "Aggiungi autenticazione admin con cookie firmato via Web Crypto API"
```

---

### Task 10: Client Supabase e CRUD lead (lib/supabase.ts)

**Files:**
- Create: `lib/supabase.ts`

**Interfaces:**
- Consumes: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (verified green in Task 6); `ROIInput`, `ROIResult`, `Lead` from `lib/schema.ts` (Task 3); `@supabase/supabase-js`
- Produces: `createLead(data): Promise<Lead>`, `updateLeadStatus(id: string, statoInvio: Lead["statoInvio"]): Promise<void>`, `getLeads(): Promise<Lead[]>` — consumed by `app/api/lead/route.ts` (Task 15) and `app/admin/page.tsx` (Task 14)

**Nota:** questo task richiede il probe di Task 6 verde (progetto Supabase reale raggiungibile). Non procedere se il probe non è passato.

- [ ] **Step 1: Write `lib/supabase.ts`**

```typescript
import { createClient } from "@supabase/supabase-js";
import type { ROIInput, ROIResult, Lead } from "./schema";

function getClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY mancanti nelle variabili d'ambiente"
    );
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

type LeadRow = {
  id: string;
  created_at: string;
  nome: string | null;
  email: string;
  azienda: string | null;
  input: ROIInput;
  risultato: ROIResult;
  stato_invio: Lead["statoInvio"];
};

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
  };
}

export async function createLead(data: {
  nome: string | null;
  email: string;
  azienda: string | null;
  input: ROIInput;
  risultato: ROIResult;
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
    })
    .select()
    .single();

  if (error || !row) {
    throw new Error(`Impossibile salvare il lead: ${error?.message}`);
  }
  return rowToLead(row as LeadRow);
}

export async function updateLeadStatus(
  id: string,
  statoInvio: Lead["statoInvio"]
): Promise<void> {
  const supabase = getClient();
  const { error } = await supabase.from("leads").update({ stato_invio: statoInvio }).eq("id", id);
  if (error) {
    throw new Error(`Impossibile aggiornare lo stato del lead ${id}: ${error.message}`);
  }
}

export async function getLeads(): Promise<Lead[]> {
  const supabase = getClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Impossibile recuperare i lead: ${error.message}`);
  }
  return (data as LeadRow[]).map(rowToLead);
}
```

- [ ] **Step 2: Write a manual verification script `scripts/verifica-lead-crud.ts`**

```typescript
import "dotenv/config";
import { createLead, getLeads, updateLeadStatus } from "../lib/supabase";

async function main() {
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
  });
  console.log("Lead creato:", lead.id, lead.statoInvio);

  await updateLeadStatus(lead.id, "inviato");
  const leads = await getLeads();
  const aggiornato = leads.find((l) => l.id === lead.id);
  console.log("Stato dopo aggiornamento:", aggiornato?.statoInvio);
  console.log(
    aggiornato?.statoInvio === "inviato" ? "OK - CRUD lead funzionante" : "ERRORE - stato non aggiornato"
  );
}

main();
```

Aggiungi lo script a `package.json`:

```json
"verifica:lead-crud": "tsx scripts/verifica-lead-crud.ts"
```

- [ ] **Step 3: Run the verification**

Run: `npm run verifica:lead-crud`
Expected: `Lead creato: <uuid> in_attesa` poi `Stato dopo aggiornamento: inviato` poi `OK - CRUD lead funzionante`

Nota: questo crea una riga di test reale nel DB Supabase — puoi cancellarla manualmente dal pannello Supabase dopo la verifica se non vuoi tenerla.

- [ ] **Step 4: Commit**

```bash
git add lib/supabase.ts scripts/verifica-lead-crud.ts package.json
git commit -m "Aggiungi client Supabase e CRUD lead"
```

---

### Task 11: Template PDF (lib/pdf/ReportDocument.tsx)

**Files:**
- Create: `lib/pdf/ReportDocument.tsx`
- Create: `scripts/genera-pdf-esempio.ts`

**Interfaces:**
- Consumes: `ROIInput`, `ROIResult` from `lib/schema.ts` (Task 3); `@react-pdf/renderer`
- Produces: `ReportDocument({ input, risultato }): JSX.Element`, `renderReportPdf(input: ROIInput, risultato: ROIResult): Promise<Buffer>` — consumed by `app/api/lead/route.ts` (Task 15)

- [ ] **Step 1: Write `lib/pdf/ReportDocument.tsx`**

```tsx
import { Document, Page, View, Text, StyleSheet, renderToStream } from "@react-pdf/renderer";
import type { ROIInput, ROIResult } from "../schema";

const CVA_RED = "#B41B14";
const CVA_INK = "#243238";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 12, color: CVA_INK },
  title: { fontSize: 20, marginBottom: 4, color: CVA_RED },
  subtitle: { fontSize: 12, marginBottom: 20 },
  sectionTitle: { fontSize: 14, marginTop: 16, marginBottom: 8, color: CVA_RED },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  label: { color: CVA_INK },
  value: { fontWeight: 700 },
  sintesi: { marginTop: 20, fontSize: 13, lineHeight: 1.4 },
  disclaimer: { marginTop: 30, fontSize: 9, color: "#666666" },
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

- [ ] **Step 2: Write the manual verification script `scripts/genera-pdf-esempio.ts`**

```typescript
import "dotenv/config";
import { writeFile, mkdir } from "node:fs/promises";
import { calculateROI } from "../lib/calculations";
import { renderReportPdf } from "../lib/pdf/ReportDocument";
import type { ROIInput } from "../lib/schema";

async function main() {
  const input: ROIInput = {
    numeroDipendenti: 5,
    oreSettimanaliRipetitive: 10,
    costoOrarioMedio: 20,
    reparto: "amministrazione",
    percentualeAutomazione: 50,
    costoMensileAI: 300,
  };
  const risultato = calculateROI(input);
  const buffer = await renderReportPdf(input, risultato);
  await mkdir(".tmp", { recursive: true });
  await writeFile(".tmp/esempio-report.pdf", buffer);
  console.log("OK - PDF generato in .tmp/esempio-report.pdf — aprilo per verificare il layout.");
}

main();
```

- [ ] **Step 3: Run the verification**

Run: `npm run pdf:esempio`
Expected: `OK - PDF generato in .tmp/esempio-report.pdf — aprilo per verificare il layout.`

Apri manualmente `.tmp/esempio-report.pdf` e verifica: titolo in rosso CVA, dati e risultati leggibili, frase di sintesi presente, disclaimer in fondo.

- [ ] **Step 4: Commit**

```bash
git add lib/pdf/ReportDocument.tsx scripts/genera-pdf-esempio.ts package.json
git commit -m "Aggiungi template PDF del report ROI"
```

(Nota: aggiungi anche `"pdf:esempio": "tsx scripts/genera-pdf-esempio.ts"` a `package.json` se non già presente dal Task 2.)

---

### Task 12: Invio email (lib/resend.ts)

**Files:**
- Create: `lib/resend.ts`
- Create: `scripts/invia-email-test.ts`

**Interfaces:**
- Consumes: `RESEND_API_KEY` (verified green in Task 8); `ROIInput`, `ROIResult` from `lib/schema.ts`; `calculateROI` and `renderReportPdf` for the test script; `resend`
- Produces: `sendReportEmail(params: { to: string; nome: string | null; input: ROIInput; risultato: ROIResult; pdfBuffer: Buffer }): Promise<void>` — consumed by `app/api/lead/route.ts` (Task 15)

- [ ] **Step 1: Write `lib/resend.ts`**

```typescript
import { Resend } from "resend";
import type { ROIInput, ROIResult } from "./schema";

const MITTENTE = "CVA - Calcolatore ROI <noreply@cvaweb.it>";

function getClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY mancante nelle variabili d'ambiente");
  }
  return new Resend(apiKey);
}

export async function sendReportEmail(params: {
  to: string;
  nome: string | null;
  input: ROIInput;
  risultato: ROIResult;
  pdfBuffer: Buffer;
}): Promise<void> {
  const resend = getClient();
  const saluto = params.nome ? `Ciao ${params.nome},` : "Ciao,";

  const { error } = await resend.emails.send({
    from: MITTENTE,
    to: params.to,
    subject: "Il tuo report ROI con l'AI Coworker",
    html: `
      <p>${saluto}</p>
      <p>In allegato trovi il report con la stima del risparmio che potresti ottenere introducendo un AI coworker nei tuoi processi.</p>
      <p>${params.risultato.fraseSintesi}</p>
      <p>Se vuoi parlarne insieme, siamo a disposizione: <a href="https://www.cvaweb.it">www.cvaweb.it</a>.</p>
      <p>A presto,<br/>Il team CVA</p>
    `,
    attachments: [
      {
        filename: "report-roi-cva.pdf",
        content: params.pdfBuffer,
      },
    ],
  });

  if (error) {
    throw new Error(`Invio email fallito: ${error.message}`);
  }
}
```

- [ ] **Step 2: Write the manual verification script `scripts/invia-email-test.ts`**

```typescript
import "dotenv/config";
import { calculateROI } from "../lib/calculations";
import { renderReportPdf } from "../lib/pdf/ReportDocument";
import { sendReportEmail } from "../lib/resend";
import type { ROIInput } from "../lib/schema";

async function main() {
  const destinatario = process.argv[2];
  if (!destinatario) {
    console.error("Uso: npm run email:test -- indirizzo@esempio.it");
    process.exit(1);
  }

  const input: ROIInput = {
    numeroDipendenti: 5,
    oreSettimanaliRipetitive: 10,
    costoOrarioMedio: 20,
    reparto: "amministrazione",
    percentualeAutomazione: 50,
  };
  const risultato = calculateROI(input);
  const pdfBuffer = await renderReportPdf(input, risultato);

  await sendReportEmail({ to: destinatario, nome: "Test", input, risultato, pdfBuffer });
  console.log(`OK - Email inviata a ${destinatario}. Controlla la casella (e lo spam).`);
}

main();
```

- [ ] **Step 3: Run the verification with a real inbox you control**

Run: `npm run email:test -- <tuo-indirizzo-email-reale>`
Expected: `OK - Email inviata a <indirizzo>. Controlla la casella (e lo spam).`

Controlla la casella indicata: dovresti ricevere un'email con oggetto "Il tuo report ROI con l'AI Coworker" e il PDF allegato. Se il dominio `cvaweb.it` non è ancora verificato su Resend (vedi Task 8), l'invio potrebbe comunque fallire con un errore relativo al mittente — in tal caso annota lo stato in `memory/progress.md` e ripeti la verifica quando il dominio risulterà verificato, senza bloccare i task successivi (il codice è comunque corretto).

- [ ] **Step 4: Commit**

```bash
git add lib/resend.ts scripts/invia-email-test.ts package.json
git commit -m "Aggiungi invio email del report via Resend"
```

---

### Task 13: Protezione /admin (middleware, login API, pagina di login)

**Files:**
- Create: `middleware.ts`
- Create: `app/api/admin-login/route.ts`
- Create: `app/admin/login/page.tsx`

**Interfaces:**
- Consumes: `verifySessionToken`, `createSessionToken`, `checkAdminPassword`, `ADMIN_SESSION_COOKIE` from `lib/auth.ts` (Task 9); `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` env vars
- Produces: a working login flow that Task 14's `/admin` page relies on being protected

- [ ] **Step 1: Write `middleware.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, ADMIN_SESSION_COOKIE } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/admin/login") {
    return NextResponse.next();
  }

  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret || !(await verifySessionToken(token, secret))) {
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
```

- [ ] **Step 2: Write `app/api/admin-login/route.ts`**

```typescript
import { NextResponse } from "next/server";
import { checkAdminPassword, createSessionToken, ADMIN_SESSION_COOKIE } from "@/lib/auth";

export async function POST(request: Request) {
  const { password } = await request.json();
  const expected = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!expected || !secret) {
    return NextResponse.json({ error: "Configurazione admin mancante" }, { status: 500 });
  }

  if (typeof password !== "string" || !checkAdminPassword(password, expected)) {
    return NextResponse.json({ error: "Password errata" }, { status: 401 });
  }

  const token = await createSessionToken(secret);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 8 * 60 * 60,
  });
  return response;
}
```

- [ ] **Step 3: Write `app/admin/login/page.tsx`**

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrore(null);
    const response = await fetch("/api/admin-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      setErrore("Password errata.");
      return;
    }
    router.push("/admin");
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-20">
      <h1 className="mb-4 text-xl font-bold text-cva-ink">Accesso area riservata</h1>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="password"
          placeholder="Password"
          className="w-full rounded-md border border-gray-300 p-2"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {errore && <p className="text-sm text-cva-red">{errore}</p>}
        <button type="submit" className="rounded-md bg-cva-red px-4 py-2 text-white">
          Entra
        </button>
      </form>
    </main>
  );
}
```

- [ ] **Step 4: Set `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` in `.env`**

Chiedi all'utente una password a piacere per l'area admin e genera un secret casuale, poi aggiorna `.env`:

```
ADMIN_PASSWORD=<password scelta dall'utente>
ADMIN_SESSION_SECRET=<stringa casuale lunga, es. generata con: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
```

- [ ] **Step 5: Verify manually**

Run: `npm run dev`, apri `http://localhost:3000/admin` nel browser.
Expected: redirect automatico a `/admin/login`. Inserisci la password sbagliata → messaggio "Password errata.". Inserisci quella corretta → redirect a `/admin` (che al momento darà 404/errore perché `app/admin/page.tsx` non esiste ancora — verrà creata nel Task 14; è normale in questo punto del piano). Stop the dev server after checking.

- [ ] **Step 6: Commit**

```bash
git add middleware.ts app/api/admin-login/route.ts app/admin/login/page.tsx
git commit -m "Aggiungi protezione /admin con login e cookie di sessione"
```

---

### Task 14: Tabella lead in /admin

**Files:**
- Create: `components/AdminTable.tsx`
- Create: `app/admin/page.tsx`

**Interfaces:**
- Consumes: `getLeads` from `lib/supabase.ts` (Task 10); `Lead` type from `lib/schema.ts`
- Produces: a working `/admin` page listing leads, now reachable after login (Task 13)

- [ ] **Step 1: Write `components/AdminTable.tsx`**

```tsx
import type { Lead } from "@/lib/schema";

function formattaEuro(valore: number): string {
  return `${Math.round(valore).toLocaleString("it-IT")}€`;
}

export function AdminTable({ leads }: { leads: Lead[] }) {
  if (leads.length === 0) {
    return <p className="text-cva-ink">Nessun lead raccolto finora.</p>;
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-gray-300 text-cva-ink">
          <th className="py-2">Data</th>
          <th className="py-2">Nome</th>
          <th className="py-2">Email</th>
          <th className="py-2">Azienda</th>
          <th className="py-2">Reparto</th>
          <th className="py-2">Risparmio lordo/anno</th>
          <th className="py-2">Stato invio</th>
        </tr>
      </thead>
      <tbody>
        {leads.map((lead) => (
          <tr key={lead.id} className="border-b border-cva-offwhite">
            <td className="py-2">{new Date(lead.createdAt).toLocaleString("it-IT")}</td>
            <td className="py-2">{lead.nome ?? "—"}</td>
            <td className="py-2">{lead.email}</td>
            <td className="py-2">{lead.azienda ?? "—"}</td>
            <td className="py-2">{lead.input.reparto}</td>
            <td className="py-2">{formattaEuro(lead.risultato.risparmioLordoAnnuo)}</td>
            <td className="py-2">{lead.statoInvio}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

- [ ] **Step 2: Write `app/admin/page.tsx`**

```tsx
import { getLeads } from "@/lib/supabase";
import { AdminTable } from "@/components/AdminTable";

export default async function AdminPage() {
  const leads = await getLeads();

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-xl font-bold text-cva-ink">Lead raccolti</h1>
      <AdminTable leads={leads} />
    </main>
  );
}
```

- [ ] **Step 3: Verify manually**

Run: `npm run dev`, vai su `http://localhost:3000/admin/login`, accedi con la password admin.
Expected: redirect a `/admin` che mostra "Nessun lead raccolto finora." (o la riga di test lasciata dal Task 10, se non l'hai cancellata). Stop the dev server after checking.

- [ ] **Step 4: Commit**

```bash
git add components/AdminTable.tsx app/admin/page.tsx
git commit -m "Aggiungi tabella lead nella pagina admin"
```

---

### Task 15: Orchestrazione lead (app/api/lead/route.ts)

**Files:**
- Create: `app/api/lead/route.ts`

**Interfaces:**
- Consumes: `roiInputSchema`, `leadCaptureSchema` from `lib/schema.ts`; `calculateROI` from `lib/calculations.ts`; `createLead`, `updateLeadStatus` from `lib/supabase.ts`; `renderReportPdf` from `lib/pdf/ReportDocument.tsx`; `sendReportEmail` from `lib/resend.ts`
- Produces: `POST /api/lead` — consumed by `components/LeadCaptureForm.tsx` (Task 17)

- [ ] **Step 1: Write `app/api/lead/route.ts`**

```typescript
import { NextResponse } from "next/server";
import { roiInputSchema, leadCaptureSchema } from "@/lib/schema";
import { calculateROI } from "@/lib/calculations";
import { createLead, updateLeadStatus } from "@/lib/supabase";
import { renderReportPdf } from "@/lib/pdf/ReportDocument";
import { sendReportEmail } from "@/lib/resend";

export async function POST(request: Request) {
  const body = await request.json();

  const inputResult = roiInputSchema.safeParse(body.input);
  const leadResult = leadCaptureSchema.safeParse(body.lead);

  if (!inputResult.success || !leadResult.success) {
    return NextResponse.json(
      {
        error: "Dati non validi",
        details: {
          input: inputResult.success ? null : inputResult.error.flatten(),
          lead: leadResult.success ? null : leadResult.error.flatten(),
        },
      },
      { status: 400 }
    );
  }

  const input = inputResult.data;
  const leadInput = leadResult.data;
  const risultato = calculateROI(input);

  const lead = await createLead({
    nome: leadInput.nome || null,
    email: leadInput.email,
    azienda: leadInput.azienda || null,
    input,
    risultato,
  });

  try {
    const pdfBuffer = await renderReportPdf(input, risultato);
    await sendReportEmail({ to: lead.email, nome: lead.nome, input, risultato, pdfBuffer });
    await updateLeadStatus(lead.id, "inviato");
    return NextResponse.json({ status: "inviato" });
  } catch (err) {
    await updateLeadStatus(lead.id, "fallito");
    console.error("Invio report fallito per il lead", lead.id, err);
    return NextResponse.json({ status: "fallito" });
  }
}
```

- [ ] **Step 2: Verify manually with curl**

Run: `npm run dev` in one terminal, then in another:

```bash
curl -X POST http://localhost:3000/api/lead \
  -H "Content-Type: application/json" \
  -d '{"input":{"numeroDipendenti":5,"oreSettimanaliRipetitive":10,"costoOrarioMedio":20,"reparto":"amministrazione","percentualeAutomazione":50},"lead":{"nome":"Test","email":"<tuo-indirizzo-reale>","azienda":"Esempio Srl"}}'
```

Expected: risposta `{"status":"inviato"}` (o `{"status":"fallito"}` se il dominio Resend non è ancora verificato — in tal caso controlla comunque che il lead sia comparso in `/admin` con stato `fallito`, a conferma che non viene perso). Controlla anche la casella email indicata. Stop the dev server after checking.

- [ ] **Step 3: Commit**

```bash
git add app/api/lead/route.ts
git commit -m "Aggiungi orchestrazione API per salvataggio lead, PDF ed email"
```

---

### Task 16: Form ROI con calcolo live (components/RoiForm.tsx)

**Files:**
- Create: `components/RoiForm.tsx`

**Interfaces:**
- Consumes: `roiInputSchema`, `REPARTI`, `ROIInput` from `lib/schema.ts`; `react-hook-form`, `@hookform/resolvers/zod`
- Produces: `RoiForm({ onChange: (input: ROIInput | null) => void })` — consumed by `app/page.tsx` (Task 18)

- [ ] **Step 1: Write `components/RoiForm.tsx`**

```tsx
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { roiInputSchema, REPARTI, type ROIInput } from "@/lib/schema";

const ETICHETTE_REPARTO: Record<(typeof REPARTI)[number], string> = {
  amministrazione: "Amministrazione",
  vendite: "Vendite/Commerciale",
  assistenza_clienti: "Assistenza clienti",
  it_tecnico: "IT/Tecnico",
  marketing: "Marketing",
  altro: "Altro",
};

export function RoiForm({ onChange }: { onChange: (input: ROIInput | null) => void }) {
  const [avanzatoAperto, setAvanzatoAperto] = useState(false);

  const {
    register,
    watch,
    formState: { errors },
  } = useForm<ROIInput>({
    resolver: zodResolver(roiInputSchema),
    mode: "onChange",
    defaultValues: { percentualeAutomazione: 50 },
  });

  const numeroDipendenti = watch("numeroDipendenti");
  const oreSettimanaliRipetitive = watch("oreSettimanaliRipetitive");
  const costoOrarioMedio = watch("costoOrarioMedio");
  const reparto = watch("reparto");
  const percentualeAutomazione = watch("percentualeAutomazione");
  const costoMensileAI = watch("costoMensileAI");

  useEffect(() => {
    const parsed = roiInputSchema.safeParse({
      numeroDipendenti,
      oreSettimanaliRipetitive,
      costoOrarioMedio,
      reparto,
      percentualeAutomazione,
      costoMensileAI,
    });
    onChange(parsed.success ? parsed.data : null);
  }, [
    numeroDipendenti,
    oreSettimanaliRipetitive,
    costoOrarioMedio,
    reparto,
    percentualeAutomazione,
    costoMensileAI,
    onChange,
  ]);

  return (
    <form className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-cva-ink">
          Numero di dipendenti coinvolti
        </label>
        <input
          type="number"
          min={1}
          className="mt-1 w-full rounded-md border border-gray-300 p-2"
          {...register("numeroDipendenti", { valueAsNumber: true })}
        />
        {errors.numeroDipendenti && (
          <p className="mt-1 text-sm text-cva-red">{errors.numeroDipendenti.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-cva-ink">
          Ore settimanali per dipendente su task ripetitivi
        </label>
        <input
          type="number"
          step="0.5"
          min={0.5}
          className="mt-1 w-full rounded-md border border-gray-300 p-2"
          {...register("oreSettimanaliRipetitive", { valueAsNumber: true })}
        />
        {errors.oreSettimanaliRipetitive && (
          <p className="mt-1 text-sm text-cva-red">{errors.oreSettimanaliRipetitive.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-cva-ink">
          Costo orario medio lordo aziendale (€/ora)
        </label>
        <p className="mb-1 text-xs text-gray-500">
          Includi stipendio, contributi e costi indiretti.
        </p>
        <input
          type="number"
          step="0.5"
          min={0.5}
          className="mt-1 w-full rounded-md border border-gray-300 p-2"
          {...register("costoOrarioMedio", { valueAsNumber: true })}
        />
        {errors.costoOrarioMedio && (
          <p className="mt-1 text-sm text-cva-red">{errors.costoOrarioMedio.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-cva-ink">
          Settore/reparto interessato
        </label>
        <select
          className="mt-1 w-full rounded-md border border-gray-300 p-2"
          {...register("reparto")}
        >
          {REPARTI.map((r) => (
            <option key={r} value={r}>
              {ETICHETTE_REPARTO[r]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-cva-ink">
          Percentuale stimata di automazione realistica: {percentualeAutomazione ?? 50}%
        </label>
        <p className="mb-1 text-xs text-gray-500">
          Quanta parte di queste ore ripetitive può essere effettivamente gestita da un AI
          coworker, in modo realistico.
        </p>
        <input
          type="range"
          min={20}
          max={80}
          className="w-full accent-cva-red"
          {...register("percentualeAutomazione", { valueAsNumber: true })}
        />
      </div>

      <div className="border-t border-gray-200 pt-4">
        <button
          type="button"
          className="text-sm font-medium text-cva-sage"
          onClick={() => setAvanzatoAperto((v) => !v)}
        >
          {avanzatoAperto ? "− Nascondi calcolo avanzato" : "+ Calcolo avanzato"}
        </button>
        {avanzatoAperto && (
          <div className="mt-3">
            <label className="block text-sm font-medium text-cva-ink">
              Costo mensile stimato dell&apos;abbonamento AI coworker (€/mese)
            </label>
            <input
              type="number"
              step="10"
              min={0}
              className="mt-1 w-full rounded-md border border-gray-300 p-2"
              {...register("costoMensileAI", { valueAsNumber: true })}
            />
          </div>
        )}
      </div>
    </form>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/RoiForm.tsx
git commit -m "Aggiungi form ROI con calcolo dal vivo"
```

---

### Task 17: Card risultato e cattura lead (components/ResultCard.tsx, components/LeadCaptureForm.tsx)

**Files:**
- Create: `components/ResultCard.tsx`
- Create: `components/LeadCaptureForm.tsx`

**Interfaces:**
- Consumes: `calculateROI` from `lib/calculations.ts`; `ROIInput`, `LeadCaptureInput`, `leadCaptureSchema` from `lib/schema.ts`; `POST /api/lead` from Task 15
- Produces: `ResultCard({ input: ROIInput })`, `LeadCaptureForm({ input: ROIInput })` — consumed by `app/page.tsx` (Task 18)

- [ ] **Step 1: Write `components/ResultCard.tsx`**

```tsx
import { calculateROI } from "@/lib/calculations";
import type { ROIInput } from "@/lib/schema";

function formattaEuro(valore: number): string {
  return `${Math.round(valore).toLocaleString("it-IT")}€`;
}

export function ResultCard({ input }: { input: ROIInput }) {
  const risultato = calculateROI(input);

  return (
    <div className="space-y-3 rounded-xl bg-cva-offwhite p-6">
      <div className="flex justify-between text-cva-ink">
        <span>Ore risparmiate a settimana</span>
        <span className="font-semibold text-cva-red">
          {risultato.oreRisparmiateSettimana.toFixed(1)} h
        </span>
      </div>
      <div className="flex justify-between text-cva-ink">
        <span>Ore risparmiate all&apos;anno</span>
        <span className="font-semibold text-cva-red">
          {risultato.oreRisparmiateAnno.toFixed(0)} h
        </span>
      </div>
      <div className="flex justify-between text-cva-ink">
        <span>Risparmio lordo annuo</span>
        <span className="font-semibold text-cva-red">
          {formattaEuro(risultato.risparmioLordoAnnuo)}
        </span>
      </div>
      {risultato.risparmioNettoAnnuo !== undefined && (
        <div className="flex justify-between text-cva-ink">
          <span>Risparmio netto annuo</span>
          <span className="font-semibold text-cva-red">
            {formattaEuro(risultato.risparmioNettoAnnuo)}
          </span>
        </div>
      )}
      {risultato.periodoPaybackMesi !== undefined && (
        <div className="flex justify-between text-cva-ink">
          <span>Tempo di rientro dell&apos;investimento</span>
          <span className="font-semibold text-cva-red">
            {risultato.periodoPaybackMesi.toFixed(1)} mesi
          </span>
        </div>
      )}
      <p className="pt-2 text-cva-ink">{risultato.fraseSintesi}</p>
      <p className="pt-2 text-xs text-gray-500">
        Stima indicativa basata sui dati inseriti, non vincolante. Contatta CVA per
        un&apos;analisi personalizzata.
      </p>
    </div>
  );
}
```

- [ ] **Step 2: Write `components/LeadCaptureForm.tsx`**

```tsx
"use client";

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
    formState: { errors },
  } = useForm<LeadCaptureInput>({ resolver: zodResolver(leadCaptureSchema) });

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
      <button
        type="submit"
        disabled={stato === "invio"}
        className="rounded-md bg-cva-red px-4 py-2 text-white disabled:opacity-50"
      >
        {stato === "invio" ? "Invio in corso..." : "Invia il mio report"}
      </button>
      {stato === "errore" && <p className="text-sm text-cva-red">Qualcosa è andato storto, riprova.</p>}
    </form>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add components/ResultCard.tsx components/LeadCaptureForm.tsx
git commit -m "Aggiungi card risultato e form di cattura lead"
```

---

### Task 18: Assemblaggio pagina principale (app/page.tsx)

**Files:**
- Modify: `app/page.tsx` (replaces the Task 2 placeholder)

**Interfaces:**
- Consumes: `RoiForm` (Task 16), `ResultCard`, `LeadCaptureForm` (Task 17), `ROIInput` from `lib/schema.ts`, logo at `public/logo-cva.jpeg` (Task 2)
- Produces: the full end-user page — no further tasks consume this, it's the final UI assembly

- [ ] **Step 1: Replace `app/page.tsx`**

```tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import { RoiForm } from "@/components/RoiForm";
import { ResultCard } from "@/components/ResultCard";
import { LeadCaptureForm } from "@/components/LeadCaptureForm";
import type { ROIInput } from "@/lib/schema";

export default function HomePage() {
  const [input, setInput] = useState<ROIInput | null>(null);

  return (
    <main className="mx-auto max-w-2xl space-y-8 px-4 py-10">
      <header className="space-y-4 text-center">
        <Image
          src="/logo-cva.jpeg"
          alt="CVA"
          width={220}
          height={112}
          priority
        />
        <h1 className="font-serif text-2xl font-bold text-cva-ink">
          Calcolatore ROI: quanto puoi risparmiare con un AI Coworker
        </h1>
        <p className="text-cva-ink">
          Rispondi a poche domande e scopri subito quante ore e quanti euro potresti
          risparmiare ogni anno.
        </p>
      </header>

      <RoiForm onChange={setInput} />

      {input && (
        <>
          <ResultCard input={input} />
          <LeadCaptureForm input={input} />
        </>
      )}

      <footer className="pt-6 text-center text-xs text-cva-sage">
        <a href="https://www.cvaweb.it">www.cvaweb.it</a> — Parliamone insieme.
      </footer>
    </main>
  );
}
```

- [ ] **Step 2: Verify end-to-end in the browser**

Run: `npm run dev`, apri `http://localhost:3000`.
Expected:
1. Logo CVA e titolo visibili in alto
2. Compilando i 5 campi obbligatori, la card risultato appare in tempo reale con numeri coerenti (es. 5 dipendenti, 10 ore, 20€/ora, 50% → 25h/settimana, 1150h/anno, 23.000€/anno)
3. Il box "Vuoi ricevere questo report..." è sempre visibile sotto il risultato
4. Inviando il form con un'email reale, ricevi il messaggio di conferma e (se il dominio Resend è verificato) l'email con PDF allegato
5. Il lead compare in `/admin` dopo il login

Stop the dev server after checking.

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "Assembla la pagina principale del calcolatore ROI"
```

---

### Task 19: SOP di architettura (architecture/*.md)

**Files:**
- Create: `architecture/calcolo-roi.md`
- Create: `architecture/generazione-pdf.md`
- Create: `architecture/invio-email-lead.md`
- Create: `architecture/autenticazione-admin.md`

**Interfaces:**
- Consumes: nothing (documentation of the Tools built in Tasks 4, 9-12)
- Produces: nothing code-facing — living SOPs to update whenever the self-annealing loop (Task 20 / future bugfixes) changes behavior

- [ ] **Step 1: Write `architecture/calcolo-roi.md`**

```markdown
# SOP — Calcolo ROI

**Tool:** `lib/calculations.ts` → `calculateROI(input: ROIInput): ROIResult`

**Obiettivo:** convertire i dati del form in una stima di ore e denaro risparmiati.

**Input:** `ROIInput` (vedi `lib/schema.ts`).

**Logica:**
1. Ore/settimana = dipendenti × ore ripetitive × (% automazione / 100)
2. Ore/anno = ore/settimana × 46 (costante fissa, non configurabile)
3. Risparmio lordo/anno = ore/anno × costo orario medio
4. Se `costoMensileAI` è presente e > 0: calcola costo AI/anno, risparmio netto/anno, e il payback in mesi (solo se il risparmio mensile supera il costo mensile AI)

**Casi limite:**
- `costoMensileAI` assente o 0 → nessun campo netto/payback nell'output (restano `undefined`)
- costo AI mensile superiore al risparmio mensile → nessun payback calcolato (evita un numero negativo o infinito privo di senso)

**Se cambia la logica:** aggiorna questa SOP PRIMA di modificare `lib/calculations.ts`, poi aggiorna i test in `lib/calculations.test.ts`.
```

- [ ] **Step 2: Write `architecture/generazione-pdf.md`**

```markdown
# SOP — Generazione PDF

**Tool:** `lib/pdf/ReportDocument.tsx` → `renderReportPdf(input, risultato): Promise<Buffer>`

**Obiettivo:** produrre un PDF in memoria col report ROI, da allegare all'email.

**Input:** `ROIInput` + `ROIResult`.

**Logica:** costruisce un `<Document>` di `@react-pdf/renderer` con i dati e il risultato, poi usa `renderToStream()` e raccoglie i chunk in un `Buffer` — **nota:** questa libreria non espone un metodo che restituisca un vero `Buffer` direttamente (né `pdf().toBuffer()` né `renderToStream()`, entrambi restituiscono uno stream Node), quindi la raccolta manuale dei chunk è necessaria e va mantenuta se la libreria viene aggiornata.

**Verifica:** `npm run pdf:esempio` genera `.tmp/esempio-report.pdf` da aprire manualmente.

**Se cambia la logica:** aggiorna questa SOP, poi rigenera il PDF di esempio per verificare visivamente il layout.
```

- [ ] **Step 3: Write `architecture/invio-email-lead.md`**

```markdown
# SOP — Invio email e gestione lead

**Tools:** `lib/supabase.ts` (`createLead`, `updateLeadStatus`, `getLeads`), `lib/resend.ts` (`sendReportEmail`)
**Navigation:** `app/api/lead/route.ts`

**Obiettivo:** non perdere mai un lead commerciale, anche se l'invio email fallisce.

**Ordine delle operazioni (invariante, non riordinare):**
1. Valida `input` e `lead` con gli schemi Zod condivisi
2. Ricalcola `ROIResult` lato server (mai fidarsi del client)
3. **Salva il lead su Supabase con `stato_invio = "in_attesa"`** — questo passo va sempre prima di PDF/email
4. Genera il PDF
5. Invia l'email
6. Aggiorna `stato_invio` a `"inviato"` o `"fallito"` in base all'esito del passo 5

**Casi limite:**
- Email fallisce (dominio non verificato, rate limit, ecc.) → il lead resta con `stato_invio = "fallito"`, visibile in `/admin`, mai cancellato
- Nessuna email lasciata dal cliente → nessuna delle operazioni 3-6 avviene

**Se cambia la logica:** aggiorna questa SOP PRIMA di riordinare le operazioni in `app/api/lead/route.ts` — l'invariante "salva prima, invia dopo" non va mai rimosso.
```

- [ ] **Step 4: Write `architecture/autenticazione-admin.md`**

```markdown
# SOP — Autenticazione admin

**Tool:** `lib/auth.ts` (`checkAdminPassword`, `createSessionToken`, `verifySessionToken`)
**Navigation:** `middleware.ts`, `app/api/admin-login/route.ts`

**Obiettivo:** proteggere `/admin` con una password condivisa, senza popup nativo del browser.

**Logica:**
1. `app/admin/login/page.tsx` invia la password a `POST /api/admin-login`
2. Se corretta, viene creato un cookie httpOnly firmato (HMAC-SHA256, validità 8 ore)
3. `middleware.ts` verifica il cookie su ogni richiesta a `/admin/*` (tranne `/admin/login`) e reindirizza al login se mancante/scaduto/non valido

**Vincolo critico:** `middleware.ts` gira su **Edge Runtime**, che non supporta il modulo Node `crypto`. La firma usa quindi la **Web Crypto API** (`crypto.subtle`), disponibile sia in Edge sia in Node — non sostituire con `crypto.createHmac` di Node, romperebbe il middleware in produzione.

**Se cambia la logica:** aggiorna questa SOP, poi verifica manualmente che sia il login (Node, via API route) sia la protezione (Edge, via middleware) continuino a funzionare — un test che passa solo in uno dei due runtime non è sufficiente.
```

- [ ] **Step 5: Commit**

```bash
git add architecture/
git commit -m "Aggiungi SOP di architettura per i Tools principali"
```

---

### Task 20: README e chiusura della Costituzione

**Files:**
- Create: `README.md`
- Modify: `CLAUDE.md` (aggiorna checklist "Stato attuale")
- Modify: `memory/progress.md` (log finale)

**Interfaces:**
- Consumes: nothing
- Produces: repo pronto per il deploy, con istruzioni complete per un lettore senza contesto pregresso

- [ ] **Step 1: Write `README.md`**

```markdown
# Calcolatore ROI AI Coworker — CVA

App Next.js che stima il risparmio (ore/€) ottenibile da una PMI introducendo un AI
coworker nei propri processi, con cattura lead opzionale (PDF via email) e area
admin per CVA.

## Stack

Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase, Resend,
`@react-pdf/renderer`, `react-hook-form` + Zod.

## Setup da zero

### 1. Clona e installa

\`\`\`bash
git clone <url-repo>
cd calcolatore-roi-cva
npm install
\`\`\`

### 2. Crea un progetto Supabase gratuito

1. Vai su https://supabase.com, crea un account/progetto gratuito
2. Apri **SQL Editor**, incolla ed esegui il contenuto di
   `supabase/migrations/001_create_leads.sql`
3. Vai in **Project Settings → API**, copia **Project URL** e **service_role key**
   (non la `anon` key)

### 3. Crea un account Resend gratuito

1. Vai su https://resend.com, crea un account gratuito
2. In **Domains**, aggiungi il dominio da cui invierai le email (es. `cvaweb.it`) e
   configura i record DNS richiesti (la verifica può richiedere fino a 72 ore)
3. In **API Keys**, crea/copia una API key

### 4. Configura le variabili d'ambiente

Copia `.env.example` in `.env` e compila:

\`\`\`
SUPABASE_URL=<project url da Supabase>
SUPABASE_SERVICE_ROLE_KEY=<service role key da Supabase>
RESEND_API_KEY=<api key da Resend>
ADMIN_PASSWORD=<scegli una password per /admin>
ADMIN_SESSION_SECRET=<stringa casuale, es. generata con: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
\`\`\`

### 5. Verifica i collegamenti esterni (Fase L)

\`\`\`bash
npm run probe:supabase
npm run probe:resend
\`\`\`

Entrambi devono stampare `OK`. Se il dominio email non è ancora verificato,
`probe:resend` lo segnala ma non blocca (è solo un requisito per il go-live).

### 6. Avvia in locale

\`\`\`bash
npm run dev
\`\`\`

Apri http://localhost:3000.

## Deploy su Vercel

1. Pusha il repo su GitHub
2. Su https://vercel.com, importa il repo (piano Hobby, gratuito)
3. In **Settings → Environment Variables**, aggiungi le stesse variabili di `.env`
4. Deploy

## Test

\`\`\`bash
npm test
\`\`\`

## Script di verifica manuale

- `npm run pdf:esempio` — genera `.tmp/esempio-report.pdf` da controllare a occhio
- `npm run email:test -- <tua-email>` — invia un report di prova a un indirizzo reale
- `npm run verifica:lead-crud` — crea/aggiorna/legge un lead di test su Supabase

## Sostituire logo e colori

- Logo: sostituisci `public/logo-cva.jpeg` con il nuovo file (stesso nome, o aggiorna
  il riferimento in `app/page.tsx`)
- Colori/font: modifica il blocco `@theme` in `app/globals.css`
```

- [ ] **Step 2: Update `CLAUDE.md`'s "Stato attuale" checklist**

Apri `CLAUDE.md`, sezione "Manutenzione e Trigger", e spunta le voci effettivamente completate a questo punto (tipicamente: progetto Supabase creato e migration eseguita, account Resend creato — lascia non spuntate quelle che restano da fare, es. verifica dominio e deploy Vercel, finché non sono effettivamente avvenute).

- [ ] **Step 3: Append a final entry to `memory/progress.md`**

```markdown

## 2026-07-23 (fine implementazione)
- Tutti i 20 task del piano completati: scaffold, schema, calcoli, Supabase, Resend, PDF, auth admin, orchestrazione lead, UI, SOP di architettura, README.
- `npm run build` e `npm test` verdi.
- Verifiche manuali eseguite: PDF di esempio, email di test, flusso end-to-end in browser, login admin.
- Prossimo passo (fuori da questo piano): deploy su Vercel da parte dell'utente, seguendo il README.
```

- [ ] **Step 4: Run the full verification suite one last time**

Run: `npm test && npm run build`
Expected: entrambi i comandi terminano senza errori.

- [ ] **Step 5: Commit**

```bash
git add README.md CLAUDE.md memory/progress.md
git commit -m "Aggiungi README e chiudi la Costituzione con lo stato finale"
```

---

## Self-Review

**Spec coverage:** ogni sezione dello spec (`docs/superpowers/specs/2026-07-23-calcolatore-roi-design.md`) è coperta — stack (Task 2), schema dati (Task 3), flusso lead robusto (Task 15 + SOP Task 19), struttura pagina/componenti (Task 16-18), brand (Task 2 colori/font, copy in Task 16-18), struttura file A.N.T. (tutte le cartelle create nei task corrispondenti), env vars/deploy (Task 20 README), fuori scope rispettato (nessuna auth utente, nessuna i18n, nessuna notifica Slack, nessun editing lead da admin).

**Placeholder scan:** nessun "TBD"/"TODO" nei task; ogni step ha codice completo o un comando eseguibile con output atteso.

**Type consistency:** `ROIInput`, `ROIResult`, `Lead`, `LeadCaptureInput` definiti una sola volta in `lib/schema.ts` (Task 3) e riusati identici in tutti i task successivi (calcoli, Supabase, PDF, email, componenti, API route) — nessuna ridefinizione parallela. `createSessionToken`/`verifySessionToken` sono `async` ovunque vengono chiamati (middleware, API route, test).
