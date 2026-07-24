import { describe, it, expect } from "vitest";
import { roiInputSchema, leadCaptureSchema } from "./schema";

describe("roiInputSchema", () => {
  const validInput = {
    numeroDipendenti: 5,
    oreSettimanaliRipetitive: 10,
    costoOrarioMedio: 20,
    reparto: "amministrazione",
    percentualeAutomazione: 50,
  };

  it("accepts a valid input without the optional costoMensileAI", () => {
    const result = roiInputSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("accepts a valid input with costoMensileAI", () => {
    const result = roiInputSchema.safeParse({ ...validInput, costoMensileAI: 300 });
    expect(result.success).toBe(true);
  });

  it("rejects numeroDipendenti below 1", () => {
    const result = roiInputSchema.safeParse({ ...validInput, numeroDipendenti: 0 });
    expect(result.success).toBe(false);
  });

  it("rejects percentualeAutomazione outside 20-80", () => {
    const result = roiInputSchema.safeParse({ ...validInput, percentualeAutomazione: 90 });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown reparto", () => {
    const result = roiInputSchema.safeParse({ ...validInput, reparto: "sconosciuto" });
    expect(result.success).toBe(false);
  });

  it("coerces numeric strings from form inputs", () => {
    const result = roiInputSchema.safeParse({ ...validInput, numeroDipendenti: "5" });
    expect(result.success).toBe(true);
  });
});

describe("leadCaptureSchema", () => {
  const validLead = { email: "mario@esempio.it", consensoPrivacy: true };

  it("accepts an email-only submission with consent given", () => {
    const result = leadCaptureSchema.safeParse(validLead);
    expect(result.success).toBe(true);
  });

  it("rejects an invalid email", () => {
    const result = leadCaptureSchema.safeParse({ ...validLead, email: "non-valida" });
    expect(result.success).toBe(false);
  });

  it("rejects a missing email", () => {
    const result = leadCaptureSchema.safeParse({ consensoPrivacy: true });
    expect(result.success).toBe(false);
  });

  it("rejects a missing consensoPrivacy", () => {
    const { consensoPrivacy, ...withoutConsent } = validLead;
    const result = leadCaptureSchema.safeParse(withoutConsent);
    expect(result.success).toBe(false);
  });

  it("rejects consensoPrivacy set to false", () => {
    const result = leadCaptureSchema.safeParse({ ...validLead, consensoPrivacy: false });
    expect(result.success).toBe(false);
  });
});
