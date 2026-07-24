# CLAUDE.md — Costituzione del Progetto

## Calcolatore ROI Digital CoWorker (CVA)

Web app Next.js a pagina singola che stima il risparmio (ore/€) ottenibile da una PMI
introducendo un Digital CoWorker, con cattura lead opzionale (PDF via email) e area admin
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
  consensoPrivacy: boolean;
};
```

## Regole comportamentali (brand CVA)

Fonte: `Loghi e brandbook/Brand book CVA.pdf`.

- Colori: `cva-red #B41B14`, `cva-ink #243238`, `cva-offwhite #EEEFF1`, `cva-sage #7A9E99`
- Font: Inter (body), Lora (titoli) — alternative del brand book ad Aptos Narrow/Constantia
- Tono: caldo ma professionale (Caregiver/Saggio/Uomo comune) — "tu" sul sito, "voi" nelle email commerciali (regola del brand book, pagina "Identità verbale")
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
- **Go-live gate**: il dominio `cvatechnology.it` deve risultare `verified` su Resend (`npm run probe:resend`) prima di affidarsi al mittente `noreply@cvatechnology.it` in produzione.
- **Stato attuale**:
  - [x] Progetto Supabase creato e migration eseguita
  - [x] Account Resend creato, dominio `cvatechnology.it` aggiunto
  - [x] Dominio `cvatechnology.it` verificato su Resend (go-live gate)
  - [ ] Deploy su Vercel completato
- **Self-annealing**: quando un bug emerge in produzione, analizza l'errore reale (log Vercel/Supabase/Resend), applica il fix nel Tool interessato in `lib/`, aggiungi un test che lo copre, poi aggiorna la SOP corrispondente in `architecture/*.md` con la lezione imparata.
