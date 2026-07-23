import type { ROIInput, ROIResult } from "./schema";

const SETTIMANE_LAVORATIVE_ANNO = 46;

const NOMI_REPARTO: Record<ROIInput["reparto"], string> = {
  amministrazione: "l'amministrazione",
  vendite: "il reparto vendite",
  assistenza_clienti: "l'assistenza clienti",
  it_tecnico: "il reparto IT/tecnico",
  marketing: "il marketing",
  altro: "il tuo team",
};

export function calculateROI(input: ROIInput): ROIResult {
  const oreRisparmiateSettimana =
    input.numeroDipendenti *
    input.oreSettimanaliRipetitive *
    (input.percentualeAutomazione / 100);

  const oreRisparmiateAnno = oreRisparmiateSettimana * SETTIMANE_LAVORATIVE_ANNO;
  const risparmioLordoAnnuo = oreRisparmiateAnno * input.costoOrarioMedio;

  let costoAiAnnuo: number | undefined;
  let risparmioNettoAnnuo: number | undefined;
  let periodoPaybackMesi: number | undefined;

  if (input.costoMensileAI !== undefined && input.costoMensileAI > 0) {
    costoAiAnnuo = input.costoMensileAI * 12;
    risparmioNettoAnnuo = risparmioLordoAnnuo - costoAiAnnuo;
    const risparmioMensile = risparmioLordoAnnuo / 12;
    if (risparmioMensile > input.costoMensileAI) {
      periodoPaybackMesi = input.costoMensileAI / risparmioMensile;
    }
  }

  const nomeReparto = NOMI_REPARTO[input.reparto];
  const fraseSintesi = `Con ${nomeReparto}, la tua azienda puo liberare circa ${oreRisparmiateSettimana.toFixed(
    1
  )} ore/settimana del team, per un risparmio stimato di ${Math.round(
    risparmioLordoAnnuo
  ).toLocaleString("it-IT")}€ l'anno.`;

  return {
    oreRisparmiateSettimana,
    oreRisparmiateAnno,
    risparmioLordoAnnuo,
    costoAiAnnuo,
    risparmioNettoAnnuo,
    periodoPaybackMesi,
    fraseSintesi,
  };
}
