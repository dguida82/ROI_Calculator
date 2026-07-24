# Design — Consenso privacy (GDPR) e coerenza brand in email/PDF

Data: 2026-07-24
Stato: approvato dall'utente, in attesa di piano di implementazione

## 1. Obiettivo

Il Calcolatore ROI AI Coworker (CVA) è già interamente implementato e unito a
`master` (vedi `docs/superpowers/specs/2026-07-23-calcolatore-roi-design.md` e
`docs/superpowers/plans/2026-07-23-calcolatore-roi-implementation.md`). Questo
documento copre due lacune emerse dopo il completamento, prima del go-live:

1. **Conformità GDPR**: il form di cattura lead salva nome, email e azienda su
   Supabase senza richiedere alcun consenso esplicito né mostrare un
   riferimento all'informativa privacy.
2. **Coerenza brand**: né l'email di consegna del report né il PDF allegato
   rispettano davvero le linee guida del brand book CVA (`Loghi e brandbook/Brand
   book CVA.pdf`) — manca il logo in entrambi, il PDF non usa i font Inter/Lora
   né tutti e 4 i colori ufficiali, l'email usa il "tu" invece del "voi"
   prescritto per le comunicazioni commerciali.

## 2. Consenso privacy (GDPR)

### Schema dati

`leadCaptureSchema` (in `lib/schema.ts`) guadagna un campo:

```typescript
consensoPrivacy: z.boolean().refine((v) => v === true, {
  message: "Devi accettare l'informativa privacy per procedere",
});
```

`leadRowSchema` / tipo `Lead` guadagnano lo stesso campo (booleano, sempre
`true` per costruzione — la validazione impedisce di salvare `false`).

### UI (`components/LeadCaptureForm.tsx`)

Checkbox obbligatoria sopra il pulsante di invio:

> ☐ Ho letto e accetto l'[informativa privacy](https://www.cvaweb.it/cva_privacy.pdf)
> (link esistente fornito da CVA, si apre in una nuova scheda)

Il pulsante "Invia il mio report" resta disabilitato finché la checkbox non è
spuntata, oltre alla validazione Zod lato server (mai fidarsi solo del client,
principio già stabilito nel progetto).

### Persistenza (accountability GDPR)

Nuova colonna sulla tabella `leads` via migration
`supabase/migrations/002_add_consenso_privacy.sql`:

```sql
alter table leads add column if not exists consenso_privacy boolean not null default false;
```

`lib/supabase.ts` (`createLead`, `rowToLead`) viene aggiornato per leggere/
scrivere il campo. `created_at` (già presente) funge da timestamp del
consenso. Questo permette a CVA di dimostrare, in caso di richiesta, che il
consenso è stato raccolto per ogni lead salvato.

### Fuori scope (per ora)

- Nessuna cancellazione lead da `/admin` (diritto all'oblio gestito
  manualmente da pannello Supabase da parte di CVA) — scelta esplicita
  dell'utente, coerente con la decisione originale di non avere editing lead
  da admin.
- Nessuna nuova informativa privacy: si collega quella già pubblicata da CVA
  su `https://www.cvaweb.it/cva_privacy.pdf`, non se ne scrive una nuova.
- Nessun consenso separato per marketing (una sola checkbox, per scelta
  esplicita dell'utente).

## 3. Coerenza brand — PDF (`lib/pdf/ReportDocument.tsx`)

- **Logo**: incluso in alto nel documento, versione originale (rosso su
  sfondo bianco) da `public/logo-cva.jpeg`, via componente `<Image>` di
  `@react-pdf/renderer`.
- **Font**: registrazione di Inter (corpo testo) e Lora (titoli) via
  `Font.register`, con gli stessi due font già usati sul sito (`next/font/google`
  lì, file `.ttf` reali qui — `@react-pdf/renderer` non supporta `next/font`).
  I file/URL esatti da usare vanno verificati contro la fonte reale durante
  l'implementazione (Google Fonts o un CDN statico affidabile), non assunti a
  memoria — stesso principio già seguito per le versioni delle dipendenze npm
  in `memory/decisions.md`.
- **Colori**: uso di tutti e 4 i colori ufficiali secondo le regole d'uso del
  brand book (pagina "Usi del colore"): `#B41B14` per titoli/evidenze,
  `#243238` per il testo principale, `#EEEFF1` come sfondo di sezione/card,
  `#7A9E99` per elementi secondari (es. etichette meno importanti o
  separatori) — oggi il PDF usa solo rosso e inchiostro.

## 4. Coerenza brand — Email (`lib/resend.ts`)

- **Logo**: allegato come immagine inline (attachment con `content_id`,
  referenziata nell'HTML via `cid:logo-cva`), così l'email è corretta da
  subito e non dipende dal deploy del sito (non ancora online). Va verificato
  durante l'implementazione se l'SDK Resend (`resend@6.18.0`, già verificato
  nel progetto) supporta davvero `content_id` per l'inline embedding; se non
  lo supportasse, il fallback documentato è un URL assoluto ospitato,
  utilizzabile solo dopo il deploy su Vercel (stesso tipo di gate già usato
  per la verifica del dominio Resend).
- **Tono**: riscrittura in seconda persona plurale ("voi"), come richiesto dal
  brand book per le email commerciali (oggi è in "tu", incoerente con la
  regola "tu sul sito, voi nelle email commerciali"). Es. "trovate in
  allegato" invece di "trovi in allegato", "i vostri processi" invece di "i
  tuoi processi".
- **CTA**: aggiunta una CTA calda da brand book — *"Parliamone insieme"* con
  link — in chiusura dell'email.
- **Nota privacy**: breve riga in calce che richiama il trattamento dati,
  coerente con il consenso raccolto nel form (es. "Hai ricevuto questa email
  perché hai richiesto questo report e acconsentito al trattamento dei tuoi
  dati secondo la nostra informativa privacy").

## 5. Fuori scope generale

- Nessuna modifica al sito pubblico (`app/page.tsx`) — usa già "tu" ed è
  coerente col brand book; la richiesta riguardava solo email e PDF.
- Nessun cambio al dominio mittente (`cvatechnology.it`) o al sito collegato
  (`cvaweb.it`) — split già confermato intenzionale.
- Nessuna gestione di versioni multiple dell'informativa privacy (se CVA
  aggiornerà il PDF in futuro, il link resta lo stesso URL).
