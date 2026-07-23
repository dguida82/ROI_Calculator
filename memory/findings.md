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

## 2026-07-23 — TypeScript 7.0.2 incompatibile con il type-checker integrato di Next.js 16.2.11
Durante la verifica di build del Task 2, `typescript@^7.0.2` (pinnato inizialmente nel piano) causava il crash sistematico di `npm run build`:
```
It looks like you're trying to use TypeScript but do not have the required package(s) installed.
Installing dependencies
... (reinstall spurio, "up to date") ...
The "id" argument must be of type string. Received undefined
Next.js build worker exited with code: 1 and signal: null
```
**Causa radice** (verificata leggendo il sorgente di `next`): TypeScript 7 ristruttura il pacchetto npm attorno al nuovo compilatore nativo — `node_modules/typescript/lib/` non contiene più `typescript.js` (il bundle monolitico classico), sostituito da binari nativi per piattaforma (es. `@typescript/typescript-win32-x64`) e da una `exports` map ristretta (`.`, `./package.json`, `./unstable/*`). Il modulo interno di Next `has-necessary-dependencies.js` verifica la presenza del file `typescript/lib/typescript.js` con un semplice `existsSync` per decidere se TypeScript è "installato": non trovandolo, considera sempre TypeScript mancante anche se è installato e perfettamente funzionante (`npx tsc --version` funziona). Next tenta quindi un reinstall automatico (no-op, ma con l'effetto collaterale di rimuovere il caret `^` da `package.json`), poi prosegue assumendo che la risoluzione sia andata a buon fine e finisce per chiamare `require(undefined)`, da cui il crash.
`next dev` non è bloccato da questo problema (la verifica avviene in background senza interrompere il serving), ma `next build` sì, sempre e in modo riproducibile.
**Risoluzione:** pinnato `typescript` a `^5.9.3` (ultima stabile della linea 5.x) invece di `^7.0.2`. Con questa versione `npm run build` completa correttamente sia la fase di compilazione Turbopack sia la fase di type-check ("Finished TypeScript in ~8.0s"). Vedi `memory/decisions.md` per il dettaglio della decisione.

## 2026-07-23 — API key Resend "restricted" è valida, non è un fallimento
Durante il Task 8 il probe Resend ha ritornato errore `restricted_api_key` con status 401. Non è un fallimento: quando un'API key è scoped a "send only" e si tenta di accedere all'endpoint `/domains`, Resend autentica correttamente la chiave ma rifiuta la richiesta con `error.name === "restricted_api_key"`. Questo è il comportamento atteso per una chiave con permessi limitati (least-privilege). L'app's `lib/resend.ts` (Task 12) non ha mai bisogno di chiamare `resend.domains.list()` — chiama solo `resend.emails.send()` — per cui una chiave scoped a "send only" è esattamente la scelta corretta di sicurezza, non una limitazione. Il probe è stato redesegnato per riconoscere questa situazione e uscire con exit code 0 (successo), aggiungendo solo una nota manuale di reminder a verificare lo stato di verifica del dominio dal pannello Resend prima del go-live.

## 2026-07-23 — react-hook-form + zodResolver con schemi che usano z.coerce
Uno schema Zod con campi `z.coerce.number()` (come `roiInputSchema`) ha un tipo "input" (`unknown`, accetta qualunque valore grezzo da coercizzare) diverso dal tipo "output" (`number`). `zodResolver` (da `@hookform/resolvers/zod`, v5.4.0) riflette questa distinzione restituendo `Resolver<input, Context, output>`. Passare un solo generico a `useForm<ROIInput>(...)` forza `input === output` e fa fallire `tsc`/`next build`. Soluzione: passare i tre generici espliciti, `useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>(...)` (vedi `components/RoiForm.tsx`) — nessun impatto sul comportamento a runtime, solo sui tipi. Se un futuro form usa `react-hook-form` + `zodResolver` su uno schema con `z.coerce`, applicare lo stesso pattern.
