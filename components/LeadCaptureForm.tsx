"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { leadCaptureSchema, type LeadCaptureInput, type ROIInput } from "@/lib/schema";

type Stato = "idle" | "invio" | "inviato" | "fallito" | "errore";

export function LeadCaptureForm({ input }: { input: ROIInput }) {
  const [stato, setStato] = useState<Stato>("idle");
  const [attesaLunga, setAttesaLunga] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<LeadCaptureInput>({ resolver: zodResolver(leadCaptureSchema) });

  const consensoDato = watch("consensoPrivacy");

  useEffect(() => {
    if (stato !== "invio") {
      setAttesaLunga(false);
      return;
    }
    const timer = setTimeout(() => setAttesaLunga(true), 3000);
    return () => clearTimeout(timer);
  }, [stato]);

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
      <label className="flex items-start gap-2 text-sm text-cva-ink">
        <input type="checkbox" className="mt-1" {...register("consensoPrivacy")} />
        <span>
          Ho letto e accetto l&apos;
          <a
            href="https://www.cvaweb.it/cva_privacy.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="text-cva-sage underline"
          >
            informativa privacy
          </a>
        </span>
      </label>
      {errors.consensoPrivacy && (
        <p className="text-sm text-cva-red">{errors.consensoPrivacy.message}</p>
      )}
      <button
        type="submit"
        disabled={stato === "invio" || !consensoDato}
        className="rounded-md bg-cva-red px-4 py-2 text-white disabled:opacity-50"
      >
        {stato === "invio" ? "Invio in corso..." : "Invia il mio report"}
      </button>
      {stato === "invio" && attesaLunga && (
        <p className="text-sm text-cva-sage">
          Stiamo preparando il tuo report, può richiedere qualche secondo in più alla prima
          richiesta della giornata.
        </p>
      )}
      {stato === "errore" && <p className="text-sm text-cva-red">Qualcosa è andato storto, riprova.</p>}
    </form>
  );
}
