import { calculateROI } from "@/lib/calculations";
import type { ROIInput } from "@/lib/schema";

function formattaEuro(valore: number): string {
  return `${Math.round(valore).toLocaleString("it-IT")}€`;
}

export function ResultCard({ input }: { input: ROIInput }) {
  const risultato = calculateROI(input);

  return (
    <div className="space-y-3 rounded-xl bg-cva-offwhite p-6">
      <div className="flex justify-between text-cva-ink">
        <span>Ore risparmiate a settimana</span>
        <span className="font-semibold text-cva-red">
          {risultato.oreRisparmiateSettimana.toFixed(1)} h
        </span>
      </div>
      <div className="flex justify-between text-cva-ink">
        <span>Ore risparmiate all&apos;anno</span>
        <span className="font-semibold text-cva-red">
          {risultato.oreRisparmiateAnno.toFixed(0)} h
        </span>
      </div>
      <div className="flex justify-between text-cva-ink">
        <span>Risparmio lordo annuo</span>
        <span className="font-semibold text-cva-red">
          {formattaEuro(risultato.risparmioLordoAnnuo)}
        </span>
      </div>
      {risultato.risparmioNettoAnnuo !== undefined && (
        <div className="flex justify-between text-cva-ink">
          <span>Risparmio netto annuo</span>
          <span className="font-semibold text-cva-red">
            {formattaEuro(risultato.risparmioNettoAnnuo)}
          </span>
        </div>
      )}
      {risultato.periodoPaybackMesi !== undefined && (
        <div className="flex justify-between text-cva-ink">
          <span>Tempo di rientro dell&apos;investimento</span>
          <span className="font-semibold text-cva-red">
            {risultato.periodoPaybackMesi.toFixed(1)} mesi
          </span>
        </div>
      )}
      <p className="pt-2 text-cva-ink">{risultato.fraseSintesi}</p>
      <p className="pt-2 text-xs text-gray-500">
        Stima indicativa basata sui dati inseriti, non vincolante. Contatta CVA per
        un&apos;analisi personalizzata.
      </p>
    </div>
  );
}
