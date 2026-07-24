# Progress — Calcolatore ROI AI Coworker (CVA)

## 2026-07-23
- Sessione di brainstorming completata con l'utente: design approvato, vedi `docs/superpowers/specs/2026-07-23-calcolatore-roi-design.md`.
- Repository Git inizializzato in locale.
- Ricerca tecnica completata: versioni reali delle dipendenze verificate via registry npm e ispezione dei file `.d.ts` (vedi `findings.md`).
- Piano di implementazione scritto in `docs/superpowers/plans/2026-07-23-calcolatore-roi-implementation.md`.
- **Fase L non ancora eseguita**: nessun progetto Supabase o account Resend creato finora. I probe (Task 6 e Task 8 del piano) devono essere eseguiti ed essere verdi prima di scrivere `lib/supabase.ts` e `lib/resend.ts`.

## 2026-07-23 (fine implementazione)
- Tutti i 20 task del piano completati: scaffold, schema, calcoli, Supabase, Resend, PDF, auth admin, orchestrazione lead, UI, SOP di architettura, README.
- `npm run build` e `npm test` verdi.
- Verifiche manuali eseguite: PDF di esempio, email di test, login admin, e flusso end-to-end in browser verificato dal controller con un test reale Playwright (form → calcolo live → cattura lead → email reale inviata → lead reale visibile in `/admin`).
- Prossimo passo (fuori da questo piano): deploy su Vercel da parte dell'utente, seguendo il README.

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
