import { createClient } from "@supabase/supabase-js";
import type { ROIInput, ROIResult, Lead } from "./schema";

function getClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY mancanti nelle variabili d'ambiente"
    );
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

type LeadRow = {
  id: string;
  created_at: string;
  nome: string | null;
  email: string;
  azienda: string | null;
  input: ROIInput;
  risultato: ROIResult;
  stato_invio: Lead["statoInvio"];
  consenso_privacy: boolean;
};

function rowToLead(row: LeadRow): Lead {
  return {
    id: row.id,
    createdAt: row.created_at,
    nome: row.nome,
    email: row.email,
    azienda: row.azienda,
    input: row.input,
    risultato: row.risultato,
    statoInvio: row.stato_invio,
    consensoPrivacy: row.consenso_privacy,
  };
}

export async function createLead(data: {
  nome: string | null;
  email: string;
  azienda: string | null;
  input: ROIInput;
  risultato: ROIResult;
  consensoPrivacy: boolean;
}): Promise<Lead> {
  const supabase = getClient();
  const { data: row, error } = await supabase
    .from("leads")
    .insert({
      nome: data.nome,
      email: data.email,
      azienda: data.azienda,
      input: data.input,
      risultato: data.risultato,
      stato_invio: "in_attesa",
      consenso_privacy: data.consensoPrivacy,
    })
    .select()
    .single();

  if (error || !row) {
    throw new Error(`Impossibile salvare il lead: ${error?.message}`);
  }
  return rowToLead(row as LeadRow);
}

export async function updateLeadStatus(
  id: string,
  statoInvio: Lead["statoInvio"]
): Promise<void> {
  const supabase = getClient();
  const { error } = await supabase.from("leads").update({ stato_invio: statoInvio }).eq("id", id);
  if (error) {
    throw new Error(`Impossibile aggiornare lo stato del lead ${id}: ${error.message}`);
  }
}

export async function getLeads(): Promise<Lead[]> {
  const supabase = getClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Impossibile recuperare i lead: ${error.message}`);
  }
  return (data as LeadRow[]).map(rowToLead);
}
