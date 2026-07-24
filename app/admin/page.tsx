import { getLeads } from "@/lib/supabase";
import { AdminTable } from "@/components/AdminTable";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const leads = await getLeads();

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-xl font-bold text-cva-ink">Lead raccolti</h1>
      <AdminTable leads={leads} />
    </main>
  );
}
