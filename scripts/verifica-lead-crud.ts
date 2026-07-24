import "dotenv/config";
import { createLead, getLeads, updateLeadStatus } from "../lib/supabase";

async function main() {
  const lead = await createLead({
    nome: "Test CRUD",
    email: "test-crud@esempio.it",
    azienda: "Esempio Srl",
    input: {
      numeroDipendenti: 5,
      oreSettimanaliRipetitive: 10,
      costoOrarioMedio: 20,
      reparto: "amministrazione",
      percentualeAutomazione: 50,
    },
    risultato: {
      oreRisparmiateSettimana: 25,
      oreRisparmiateAnno: 1150,
      risparmioLordoAnnuo: 23000,
      fraseSintesi: "Test",
    },
    consensoPrivacy: true,
  });
  console.log("Lead creato:", lead.id, lead.statoInvio);

  await updateLeadStatus(lead.id, "inviato");
  const leads = await getLeads();
  const aggiornato = leads.find((l) => l.id === lead.id);
  console.log("Stato dopo aggiornamento:", aggiornato?.statoInvio);
  console.log(
    aggiornato?.statoInvio === "inviato" ? "OK - CRUD lead funzionante" : "ERRORE - stato non aggiornato"
  );
}

main();
