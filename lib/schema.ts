import { z } from "zod";

export const REPARTI = [
  "amministrazione",
  "vendite",
  "assistenza_clienti",
  "it_tecnico",
  "marketing",
  "altro",
] as const;

export const roiInputSchema = z.object({
  numeroDipendenti: z.coerce.number().int().min(1, "Deve essere almeno 1"),
  oreSettimanaliRipetitive: z.coerce.number().positive("Deve essere maggiore di 0"),
  costoOrarioMedio: z.coerce.number().positive("Deve essere maggiore di 0"),
  reparto: z.enum(REPARTI),
  percentualeAutomazione: z.coerce.number().min(20).max(80),
  costoMensileAI: z.coerce.number().min(0).optional(),
});

export type ROIInput = z.infer<typeof roiInputSchema>;

export const leadCaptureSchema = z.object({
  nome: z.string().trim().max(200).optional().or(z.literal("")),
  email: z.string().trim().email("Inserisci un'email valida"),
  azienda: z.string().trim().max(200).optional().or(z.literal("")),
  consensoPrivacy: z.boolean().refine((v) => v === true, {
    message: "Devi accettare l'informativa privacy per procedere",
  }),
});

export type LeadCaptureInput = z.infer<typeof leadCaptureSchema>;

export const roiResultSchema = z.object({
  oreRisparmiateSettimana: z.number(),
  oreRisparmiateAnno: z.number(),
  risparmioLordoAnnuo: z.number(),
  costoAiAnnuo: z.number().optional(),
  risparmioNettoAnnuo: z.number().optional(),
  periodoPaybackMesi: z.number().optional(),
  fraseSintesi: z.string(),
});

export type ROIResult = z.infer<typeof roiResultSchema>;

export const leadRowSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  nome: z.string().nullable(),
  email: z.string(),
  azienda: z.string().nullable(),
  input: roiInputSchema,
  risultato: roiResultSchema,
  statoInvio: z.enum(["in_attesa", "inviato", "fallito"]),
  consensoPrivacy: z.boolean(),
});

export type Lead = z.infer<typeof leadRowSchema>;
