"use client";

import { useState } from "react";
import Image from "next/image";
import { RoiForm } from "@/components/RoiForm";
import { ResultCard } from "@/components/ResultCard";
import { LeadCaptureForm } from "@/components/LeadCaptureForm";
import type { ROIInput } from "@/lib/schema";

export default function HomePage() {
  const [input, setInput] = useState<ROIInput | null>(null);

  return (
    <main className="mx-auto max-w-2xl space-y-8 px-4 py-10">
      <header className="space-y-4 text-center">
        <Image
          src="/logo-cva.jpeg"
          alt="CVA"
          width={220}
          height={112}
          priority
        />
        <h1 className="font-serif text-2xl font-bold text-cva-ink">
          Calcolatore ROI: quanto puoi risparmiare con un Digital CoWorker
        </h1>
        <p className="text-cva-ink">
          Rispondi a poche domande e scopri subito quante ore e quanti euro potresti
          risparmiare ogni anno.
        </p>
      </header>

      <RoiForm onChange={setInput} />

      {input && (
        <>
          <ResultCard input={input} />
          <LeadCaptureForm input={input} />
        </>
      )}

      <footer className="pt-6 text-center text-xs text-cva-sage">
        <a href="https://www.cvaweb.it">www.cvaweb.it</a> — Parliamone insieme.
      </footer>
    </main>
  );
}
