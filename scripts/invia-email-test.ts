import "dotenv/config";
import { calculateROI } from "../lib/calculations";
import { renderReportPdf } from "../lib/pdf/ReportDocument";
import { sendReportEmail } from "../lib/resend";
import type { ROIInput } from "../lib/schema";

async function main() {
  const destinatario = process.argv[2];
  if (!destinatario) {
    console.error("Uso: npm run email:test -- indirizzo@esempio.it");
    process.exit(1);
  }

  const input: ROIInput = {
    numeroDipendenti: 5,
    oreSettimanaliRipetitive: 10,
    costoOrarioMedio: 20,
    reparto: "amministrazione",
    percentualeAutomazione: 50,
  };
  const risultato = calculateROI(input);
  const pdfBuffer = await renderReportPdf(input, risultato);

  await sendReportEmail({ to: destinatario, nome: "Test", input, risultato, pdfBuffer });
  console.log(`OK - Email inviata a ${destinatario}. Controlla la casella (e lo spam).`);
}

main();
