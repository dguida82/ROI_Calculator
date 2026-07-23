import "dotenv/config";
import { Resend } from "resend";

async function main() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("Manca RESEND_API_KEY nel file .env");
    process.exit(1);
  }

  const resend = new Resend(apiKey);
  const { data, error } = await resend.domains.list();

  if (error) {
    // Check if the error is due to restricted API key (which is valid, just scoped)
    if (error.name === "restricted_api_key") {
      console.log("OK - API key Resend valida (permessi limitati: solo invio email — sufficiente per questo progetto, che non ha bisogno di gestire domini via API).");
      console.log("Verifica manualmente lo stato di verifica del dominio 'cvatechnology.it' dal pannello Resend (Domains) prima del go-live.");
      process.exit(0);
    }

    // For any other error, treat as invalid/failed
    console.error("API key Resend non valida o richiesta fallita:");
    console.error(error.message);
    process.exit(1);
  }

  // Success path: domains list succeeded (full-access key)
  console.log("OK - API key Resend valida.");
  const domains = data?.data ?? [];
  const cvaDomain = domains.find((d) => d.name === "cvatechnology.it");

  if (!cvaDomain) {
    console.warn(
      "ATTENZIONE: dominio 'cvatechnology.it' non ancora aggiunto su Resend. Aggiungilo dal pannello Resend prima del go-live."
    );
  } else {
    console.log(`Stato dominio cvatechnology.it su Resend: ${cvaDomain.status}`);
    if (cvaDomain.status !== "verified") {
      console.warn(
        "ATTENZIONE: il dominio non e ancora verificato. Fino ad allora le email potrebbero non partire correttamente con il mittente noreply@cvatechnology.it."
      );
    }
  }
}

main();
