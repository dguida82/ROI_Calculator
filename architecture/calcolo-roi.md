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
