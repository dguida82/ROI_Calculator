import { describe, it, expect } from "vitest";
import { calculateROI } from "./calculations";
import type { ROIInput } from "./schema";

const baseInput: ROIInput = {
  numeroDipendenti: 5,
  oreSettimanaliRipetitive: 10,
  costoOrarioMedio: 20,
  reparto: "amministrazione",
  percentualeAutomazione: 50,
};

describe("calculateROI", () => {
  it("calcola ore e risparmio lordo senza costo AI", () => {
    const result = calculateROI(baseInput);
    expect(result.oreRisparmiateSettimana).toBeCloseTo(25); // 5*10*0.5
    expect(result.oreRisparmiateAnno).toBeCloseTo(1150); // 25*46
    expect(result.risparmioLordoAnnuo).toBeCloseTo(23000); // 1150*20
    expect(result.costoAiAnnuo).toBeUndefined();
    expect(result.risparmioNettoAnnuo).toBeUndefined();
    expect(result.periodoPaybackMesi).toBeUndefined();
  });

  it("calcola risparmio netto e payback quando e presente il costo AI", () => {
    const result = calculateROI({ ...baseInput, costoMensileAI: 500 });
    expect(result.costoAiAnnuo).toBeCloseTo(6000);
    expect(result.risparmioNettoAnnuo).toBeCloseTo(17000); // 23000-6000
    // risparmio mensile = 23000/12 = 1916.67, payback = 500/1916.67
    expect(result.periodoPaybackMesi).toBeCloseTo(0.2609, 3);
  });

  it("non calcola il payback se il costo AI supera il risparmio mensile", () => {
    const result = calculateROI({ ...baseInput, costoMensileAI: 5000 });
    expect(result.periodoPaybackMesi).toBeUndefined();
  });

  it("include il nome del reparto nella frase di sintesi", () => {
    const result = calculateROI({ ...baseInput, reparto: "vendite" });
    expect(result.fraseSintesi).toContain("il reparto vendite");
  });
});
