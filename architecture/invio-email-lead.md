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
