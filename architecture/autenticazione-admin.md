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
