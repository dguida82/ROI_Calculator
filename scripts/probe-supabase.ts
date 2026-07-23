import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.error("Mancano SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY nel file .env");
    process.exit(1);
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { error, count } = await supabase
    .from("leads")
    .select("*", { count: "exact", head: true });

  if (error) {
    console.error("Connessione a Supabase fallita o tabella 'leads' non trovata:");
    console.error(error.message);
    process.exit(1);
  }

  console.log(`OK - Supabase raggiungibile. Righe attuali in 'leads': ${count ?? 0}`);
}

main();
