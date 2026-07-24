import { Resend } from "resend";
import type { ROIInput, ROIResult } from "./schema";
import { LOGO_BUFFER } from "./logo";

const MITTENTE = "CVA - Calcolatore ROI <noreply@cvatechnology.it>";
const LOGO_CONTENT_ID = "logo-cva";

function getClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY mancante nelle variabili d'ambiente");
  }
  return new Resend(apiKey);
}

export function buildReportEmail(params: {
  to: string;
  nome: string | null;
  risultato: ROIResult;
  pdfBuffer: Buffer;
}) {
  const saluto = params.nome ? `Buongiorno ${params.nome},` : "Buongiorno,";
  const ore = params.risultato.oreRisparmiateSettimana.toFixed(1);
  const euro = Math.round(params.risultato.risparmioLordoAnnuo).toLocaleString("it-IT");
  const sintesiVoi = `In base ai dati che ci avete fornito, potreste liberare circa ${ore} ore/settimana del team, per un risparmio stimato di ${euro}€ l'anno.`;

  return {
    from: MITTENTE,
    to: params.to,
    subject: "Il vostro report ROI con il Digital CoWorker",
    html: `
      <p>${saluto}</p>
      <p>Vi confermiamo che trovate in allegato il report con la stima del risparmio
      che potreste ottenere introducendo un Digital CoWorker nei vostri processi.</p>
      <p>${sintesiVoi}</p>
      <p>Parliamone insieme: <a href="https://www.cvaweb.it">contattateci per un confronto</a>.</p>
      <p>A presto,<br/>Il team CVA</p>
      <img src="cid:${LOGO_CONTENT_ID}" alt="CVA - Your technology partner" width="120" />
      <p style="font-size:11px;color:#7A9E99;">
        Avete ricevuto questa email perché avete richiesto questo report tramite il
        Calcolatore ROI di CVA e acconsentito al trattamento dei vostri dati secondo la
        nostra <a href="https://www.cvaweb.it/cva_privacy.pdf">informativa privacy</a>.
      </p>
    `,
    attachments: [
      {
        filename: "report-roi-cva.pdf",
        content: params.pdfBuffer,
      },
      {
        filename: "logo-cva.jpg",
        content: LOGO_BUFFER,
        contentId: LOGO_CONTENT_ID,
      },
    ],
  };
}

export async function sendReportEmail(params: {
  to: string;
  nome: string | null;
  input: ROIInput;
  risultato: ROIResult;
  pdfBuffer: Buffer;
}): Promise<void> {
  const resend = getClient();
  const email = buildReportEmail(params);
  const { error } = await resend.emails.send(email);

  if (error) {
    throw new Error(`Invio email fallito: ${error.message}`);
  }
}
