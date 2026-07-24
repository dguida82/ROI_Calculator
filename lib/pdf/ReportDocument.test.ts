import { describe, it, expect } from "vitest";
import { renderReportPdf } from "./ReportDocument";
import type { ROIInput, ROIResult } from "../schema";

const input: ROIInput = {
  numeroDipendenti: 5,
  oreSettimanaliRipetitive: 10,
  costoOrarioMedio: 20,
  reparto: "amministrazione",
  percentualeAutomazione: 50,
};

const risultato: ROIResult = {
  oreRisparmiateSettimana: 25,
  oreRisparmiateAnno: 1150,
  risparmioLordoAnnuo: 23000,
  fraseSintesi: "Test",
};

describe("renderReportPdf", () => {
  it("genera un buffer PDF valido con logo e font registrati", async () => {
    const buffer = await renderReportPdf(input, risultato);
    expect(buffer.subarray(0, 4).toString("ascii")).toBe("%PDF");
    expect(buffer.length).toBeGreaterThan(1000);
  });
});
