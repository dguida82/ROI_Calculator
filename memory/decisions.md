# Decisions — Calcolatore ROI AI Coworker (CVA)

## Database: Supabase (non Vercel Postgres)
**Perché:** nessuna preferenza specifica per l'ecosistema Vercel; Supabase offre un free tier più generoso senza limite di ore di compute. **Come applicarlo:** accesso solo server-side con `SUPABASE_SERVICE_ROLE_KEY`, nessuna policy RLS pubblica da gestire.

## Mittente email: dominio verificato cvatechnology.it (non onboarding@resend.dev)
**Perché:** più professionale e credibile per un cliente PMI; accesso al DNS del dominio CVA disponibile. **Nota:** durante il Task 7 l'utente ha aggiunto su Resend il dominio `cvatechnology.it` invece di `cvaweb.it` (deciso inizialmente in fase di brainstorming) — tutti i riferimenti al mittente nel codice (Task 8 probe, Task 12 `lib/resend.ts`) usano `cvatechnology.it`. **Come applicarlo:** il probe Resend (Task 8) verifica lo stato del dominio ma non blocca lo sviluppo — la verifica DNS può richiedere fino a 72 ore ed è un gate solo per il go-live, non per scrivere codice.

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

## TypeScript: 5.9.3 stabile (non 7.0.2)
**Perché:** il type-checker integrato di Next.js 16.2.11 non supporta ancora la ristrutturazione del pacchetto introdotta da TypeScript 7 (il nuovo compilatore nativo elimina `typescript/lib/typescript.js`, file su cui Next si basa per rilevare l'installazione di TypeScript); il risultato è un crash sistematico e riproducibile di `npm run build` (`require(undefined)`), scoperto e diagnosticato a fondo durante la verifica di build del Task 2. TypeScript è una devDependency usata solo per il type-checking in fase di build: non incide sulla superficie API a runtime delle altre dipendenze (zod, resend, @supabase/supabase-js, @react-pdf/renderer, @hookform/resolvers), quindi il downgrade non comporta rischi per il resto del piano. **Come applicarlo:** usare la linea 5.9.x (`^5.9.3`) per questo progetto finché Next.js non rilascia una versione compatibile con la nuova struttura del pacchetto TypeScript 7; non serve `ignoreBuildErrors` né altre eccezioni nel type-check.
