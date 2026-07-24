import { describe, it, expect } from "vitest";
import { buildReportEmail } from "./resend";
import type { ROIResult } from "./schema";

const risultato: ROIResult = {
  oreRisparmiateSettimana: 25,
  oreRisparmiateAnno: 1150,
  risparmioLordoAnnuo: 23000,
  fraseSintesi: "Con l'amministrazione, la tua azienda può liberare circa 25.0 ore/settimana del team.",
};

describe("buildReportEmail", () => {
  it("usa la seconda persona plurale (voi), non il tu", () => {
    const email = buildReportEmail({
      to: "mario@esempio.it",
      nome: "Mario",
      risultato,
      pdfBuffer: Buffer.from("pdf"),
    });
    expect(email.html).toContain("trovate in allegato");
    expect(email.html).toContain("vostri processi");
    expect(email.html).not.toMatch(/\btrovi\b/);
    expect(email.html).not.toMatch(/\btuoi\b/);
    // La fraseSintesi condivisa con ResultCard è scritta in seconda persona
    // singolare (tu) ed è corretta lì, ma non deve mai finire verbatim
    // nell'email, che è in seconda persona plurale (voi).
    expect(email.html).not.toContain(risultato.fraseSintesi);
    expect(email.html).not.toMatch(/\btu[ao]?\b/i);
  });

  it("allega il logo come immagine inline referenziata via cid", () => {
    const email = buildReportEmail({
      to: "mario@esempio.it",
      nome: null,
      risultato,
      pdfBuffer: Buffer.from("pdf"),
    });
    const logoAttachment = email.attachments.find((a) => a.contentId === "logo-cva");
    expect(logoAttachment).toBeDefined();
    expect(email.html).toContain('src="cid:logo-cva"');
  });

  it("include il link all'informativa privacy esistente", () => {
    const email = buildReportEmail({
      to: "mario@esempio.it",
      nome: null,
      risultato,
      pdfBuffer: Buffer.from("pdf"),
    });
    expect(email.html).toContain("https://www.cvaweb.it/cva_privacy.pdf");
  });

  it("include la CTA calda da brand book", () => {
    const email = buildReportEmail({
      to: "mario@esempio.it",
      nome: null,
      risultato,
      pdfBuffer: Buffer.from("pdf"),
    });
    expect(email.html).toContain("Parliamone insieme");
  });

  it("include l'allegato PDF invariato", () => {
    const email = buildReportEmail({
      to: "mario@esempio.it",
      nome: null,
      risultato,
      pdfBuffer: Buffer.from("pdf-content"),
    });
    const pdfAttachment = email.attachments.find((a) => a.filename === "report-roi-cva.pdf");
    expect(pdfAttachment?.content).toEqual(Buffer.from("pdf-content"));
  });
});
