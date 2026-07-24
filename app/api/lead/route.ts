import { NextResponse } from "next/server";
import { roiInputSchema, leadCaptureSchema } from "@/lib/schema";
import { calculateROI } from "@/lib/calculations";
import { createLead, updateLeadStatus } from "@/lib/supabase";
import { renderReportPdf } from "@/lib/pdf/ReportDocument";
import { sendReportEmail } from "@/lib/resend";

export async function POST(request: Request) {
  const body = await request.json();

  const inputResult = roiInputSchema.safeParse(body.input);
  const leadResult = leadCaptureSchema.safeParse(body.lead);

  if (!inputResult.success || !leadResult.success) {
    return NextResponse.json(
      {
        error: "Dati non validi",
        details: {
          input: inputResult.success ? null : inputResult.error.flatten(),
          lead: leadResult.success ? null : leadResult.error.flatten(),
        },
      },
      { status: 400 }
    );
  }

  const input = inputResult.data;
  const leadInput = leadResult.data;
  const risultato = calculateROI(input);

  const lead = await createLead({
    nome: leadInput.nome || null,
    email: leadInput.email,
    azienda: leadInput.azienda || null,
    input,
    risultato,
    consensoPrivacy: leadInput.consensoPrivacy,
  });

  try {
    const pdfBuffer = await renderReportPdf(input, risultato);
    await sendReportEmail({ to: lead.email, nome: lead.nome, input, risultato, pdfBuffer });
    await updateLeadStatus(lead.id, "inviato");
    return NextResponse.json({ status: "inviato" });
  } catch (err) {
    await updateLeadStatus(lead.id, "fallito");
    console.error("Invio report fallito per il lead", lead.id, err);
    return NextResponse.json({ status: "fallito" });
  }
}
