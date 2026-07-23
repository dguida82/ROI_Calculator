"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { roiInputSchema, REPARTI, type ROIInput } from "@/lib/schema";

// `roiInputSchema` usa `z.coerce.number()` sui campi numerici: il tipo "input" di Zod per
// questi campi è `unknown` (accetta qualunque valore grezzo da coercizzare), mentre il tipo
// "output" (ROIInput) ha `number`. zodResolver riflette questa distinzione restituendo
// Resolver<input, Context, output>: per farlo combaciare con `useForm` serve passare i tre
// generici espliciti invece del solo `ROIInput` (che forzerebbe input === output).
type RoiFormValues = z.input<typeof roiInputSchema>;

const ETICHETTE_REPARTO: Record<(typeof REPARTI)[number], string> = {
  amministrazione: "Amministrazione",
  vendite: "Vendite/Commerciale",
  assistenza_clienti: "Assistenza clienti",
  it_tecnico: "IT/Tecnico",
  marketing: "Marketing",
  altro: "Altro",
};

export function RoiForm({ onChange }: { onChange: (input: ROIInput | null) => void }) {
  const [avanzatoAperto, setAvanzatoAperto] = useState(false);

  const {
    register,
    watch,
    formState: { errors },
  } = useForm<RoiFormValues, unknown, ROIInput>({
    resolver: zodResolver(roiInputSchema),
    mode: "onChange",
    defaultValues: { percentualeAutomazione: 50 },
  });

  const numeroDipendenti = watch("numeroDipendenti");
  const oreSettimanaliRipetitive = watch("oreSettimanaliRipetitive");
  const costoOrarioMedio = watch("costoOrarioMedio");
  const reparto = watch("reparto");
  const percentualeAutomazione = watch("percentualeAutomazione");
  const costoMensileAI = watch("costoMensileAI");

  useEffect(() => {
    const parsed = roiInputSchema.safeParse({
      numeroDipendenti,
      oreSettimanaliRipetitive,
      costoOrarioMedio,
      reparto,
      percentualeAutomazione,
      costoMensileAI,
    });
    onChange(parsed.success ? parsed.data : null);
  }, [
    numeroDipendenti,
    oreSettimanaliRipetitive,
    costoOrarioMedio,
    reparto,
    percentualeAutomazione,
    costoMensileAI,
    onChange,
  ]);

  return (
    <form className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-cva-ink">
          Numero di dipendenti coinvolti
        </label>
        <input
          type="number"
          min={1}
          className="mt-1 w-full rounded-md border border-gray-300 p-2"
          {...register("numeroDipendenti", { valueAsNumber: true })}
        />
        {errors.numeroDipendenti && (
          <p className="mt-1 text-sm text-cva-red">{errors.numeroDipendenti.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-cva-ink">
          Ore settimanali per dipendente su task ripetitivi
        </label>
        <input
          type="number"
          step="0.5"
          min={0.5}
          className="mt-1 w-full rounded-md border border-gray-300 p-2"
          {...register("oreSettimanaliRipetitive", { valueAsNumber: true })}
        />
        {errors.oreSettimanaliRipetitive && (
          <p className="mt-1 text-sm text-cva-red">{errors.oreSettimanaliRipetitive.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-cva-ink">
          Costo orario medio lordo aziendale (€/ora)
        </label>
        <p className="mb-1 text-xs text-gray-500">
          Includi stipendio, contributi e costi indiretti.
        </p>
        <input
          type="number"
          step="0.5"
          min={0.5}
          className="mt-1 w-full rounded-md border border-gray-300 p-2"
          {...register("costoOrarioMedio", { valueAsNumber: true })}
        />
        {errors.costoOrarioMedio && (
          <p className="mt-1 text-sm text-cva-red">{errors.costoOrarioMedio.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-cva-ink">
          Settore/reparto interessato
        </label>
        <select
          className="mt-1 w-full rounded-md border border-gray-300 p-2"
          {...register("reparto")}
        >
          {REPARTI.map((r) => (
            <option key={r} value={r}>
              {ETICHETTE_REPARTO[r]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-cva-ink">
          Percentuale stimata di automazione realistica:{" "}
          {(percentualeAutomazione as number | undefined) ?? 50}%
        </label>
        <p className="mb-1 text-xs text-gray-500">
          Quanta parte di queste ore ripetitive può essere effettivamente gestita da un AI
          coworker, in modo realistico.
        </p>
        <input
          type="range"
          min={20}
          max={80}
          className="w-full accent-cva-red"
          {...register("percentualeAutomazione", { valueAsNumber: true })}
        />
      </div>

      <div className="border-t border-gray-200 pt-4">
        <button
          type="button"
          className="text-sm font-medium text-cva-sage"
          onClick={() => setAvanzatoAperto((v) => !v)}
        >
          {avanzatoAperto ? "− Nascondi calcolo avanzato" : "+ Calcolo avanzato"}
        </button>
        {avanzatoAperto && (
          <div className="mt-3">
            <label className="block text-sm font-medium text-cva-ink">
              Costo mensile stimato dell&apos;abbonamento AI coworker (€/mese)
            </label>
            <input
              type="number"
              step="10"
              min={0}
              className="mt-1 w-full rounded-md border border-gray-300 p-2"
              {...register("costoMensileAI", { valueAsNumber: true })}
            />
          </div>
        )}
      </div>
    </form>
  );
}
