import "dotenv/config";
import { writeFile, mkdir } from "node:fs/promises";
import { calculateROI } from "../lib/calculations";
import { renderReportPdf } from "../lib/pdf/ReportDocument";
import type { ROIInput } from "../lib/schema";

async function main() {
  const input: ROIInput = {
    numeroDipendenti: 5,
    oreSettimanaliRipetitive: 10,
    costoOrarioMedio: 20,
    reparto: "amministrazione",
    percentualeAutomazione: 50,
    costoMensileAI: 300,
  };
  const risultato = calculateROI(input);
  const buffer = await renderReportPdf(input, risultato);
  await mkdir(".tmp", { recursive: true });
  await writeFile(".tmp/esempio-report.pdf", buffer);
  console.log("OK - PDF generato in .tmp/esempio-report.pdf — aprilo per verificare il layout.");
}

main();
