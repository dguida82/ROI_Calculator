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
