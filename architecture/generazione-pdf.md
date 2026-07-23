# SOP — Generazione PDF

**Tool:** `lib/pdf/ReportDocument.tsx` → `renderReportPdf(input, risultato): Promise<Buffer>`

**Obiettivo:** produrre un PDF in memoria col report ROI, da allegare all'email.

**Input:** `ROIInput` + `ROIResult`.

**Logica:** costruisce un `<Document>` di `@react-pdf/renderer` con i dati e il risultato, poi usa `renderToStream()` e raccoglie i chunk in un `Buffer` — **nota:** questa libreria non espone un metodo che restituisca un vero `Buffer` direttamente (né `pdf().toBuffer()` né `renderToStream()`, entrambi restituiscono uno stream Node), quindi la raccolta manuale dei chunk è necessaria e va mantenuta se la libreria viene aggiornata.

**Verifica:** `npm run pdf:esempio` genera `.tmp/esempio-report.pdf` da aprire manualmente.

**Se cambia la logica:** aggiorna questa SOP, poi rigenera il PDF di esempio per verificare visivamente il layout.
