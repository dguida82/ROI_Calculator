import { Resend } from "resend";
import type { ROIInput, ROIResult } from "./schema";

const MITTENTE = "CVA - Calcolatore ROI <noreply@cvatechnology.it>";

function getClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY mancante nelle variabili d'ambiente");
  }
  return new Resend(apiKey);
}

export async function sendReportEmail(params: {
  to: string;
  nome: string | null;
  input: ROIInput;
  risultato: ROIResult;
  pdfBuffer: Buffer;
}): Promise<void> {
  const resend = getClient();
  const saluto = params.nome ? `Ciao ${params.nome},` : "Ciao,";

  const { error } = await resend.emails.send({
    from: MITTENTE,
    to: params.to,
    subject: "Il tuo report ROI con l'AI Coworker",
    html: `
      <p>${saluto}</p>
      <p>In allegato trovi il report con la stima del risparmio che potresti ottenere introducendo un AI coworker nei tuoi processi.</p>
      <p>${params.risultato.fraseSintesi}</p>
      <p>Se vuoi parlarne insieme, siamo a disposizione: <a href="https://www.cvaweb.it">www.cvaweb.it</a>.</p>
      <p>A presto,<br/>Il team CVA</p>
    `,
    attachments: [
      {
        filename: "report-roi-cva.pdf",
        content: params.pdfBuffer,
      },
    ],
  });

  if (error) {
    throw new Error(`Invio email fallito: ${error.message}`);
  }
}
