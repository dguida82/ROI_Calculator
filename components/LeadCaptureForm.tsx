"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { leadCaptureSchema, type LeadCaptureInput, type ROIInput } from "@/lib/schema";

type Stato = "idle" | "invio" | "inviato" | "fallito" | "errore";

export function LeadCaptureForm({ input }: { input: ROIInput }) {
  const [stato, setStato] = useState<Stato>("idle");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LeadCaptureInput>({ resolver: zodResolver(leadCaptureSchema) });

  async function onSubmit(lead: LeadCaptureInput) {
    setStato("invio");
    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, lead }),
      });
      if (!response.ok) {
        setStato("errore");
        return;
      }
      const body = await response.json();
      setStato(body.status === "inviato" ? "inviato" : "fallito");
    } catch {
      setStato("errore");
    }
  }

  if (stato === "inviato") {
    return (
      <p className="rounded-md bg-cva-offwhite p-4 text-cva-ink">
        Report inviato! Il team CVA potrebbe contattarti per approfondire.
      </p>
    );
  }

  if (stato === "fallito") {
    return (
      <p className="rounded-md bg-cva-offwhite p-4 text-cva-ink">
        Abbiamo salvato la tua richiesta, ma l&apos;invio dell&apos;email non è riuscito. Il
        team CVA ti contatterà direttamente.
      </p>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-3 rounded-md border border-gray-200 p-4"
    >
      <p className="font-medium text-cva-ink">Vuoi ricevere questo report in PDF via email?</p>
      <input
        placeholder="Nome"
        className="w-full rounded-md border border-gray-300 p-2"
        {...register("nome")}
      />
      <input
        placeholder="Email"
        className="w-full rounded-md border border-gray-300 p-2"
        {...register("email")}
      />
      {errors.email && <p className="text-sm text-cva-red">{errors.email.message}</p>}
      <input
        placeholder="Azienda"
        className="w-full rounded-md border border-gray-300 p-2"
        {...register("azienda")}
      />
      <button
        type="submit"
        disabled={stato === "invio"}
        className="rounded-md bg-cva-red px-4 py-2 text-white disabled:opacity-50"
      >
        {stato === "invio" ? "Invio in corso..." : "Invia il mio report"}
      </button>
      {stato === "errore" && <p className="text-sm text-cva-red">Qualcosa è andato storto, riprova.</p>}
    </form>
  );
}
