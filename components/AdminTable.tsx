import type { Lead } from "@/lib/schema";

function formattaEuro(valore: number): string {
  return `${Math.round(valore).toLocaleString("it-IT")}€`;
}

export function AdminTable({ leads }: { leads: Lead[] }) {
  if (leads.length === 0) {
    return <p className="text-cva-ink">Nessun lead raccolto finora.</p>;
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-gray-300 text-cva-ink">
          <th className="py-2">Data</th>
          <th className="py-2">Nome</th>
          <th className="py-2">Email</th>
          <th className="py-2">Azienda</th>
          <th className="py-2">Reparto</th>
          <th className="py-2">Risparmio lordo/anno</th>
          <th className="py-2">Stato invio</th>
        </tr>
      </thead>
      <tbody>
        {leads.map((lead) => (
          <tr key={lead.id} className="border-b border-cva-offwhite">
            <td className="py-2">{new Date(lead.createdAt).toLocaleString("it-IT")}</td>
            <td className="py-2">{lead.nome ?? "—"}</td>
            <td className="py-2">{lead.email}</td>
            <td className="py-2">{lead.azienda ?? "—"}</td>
            <td className="py-2">{lead.input.reparto}</td>
            <td className="py-2">{formattaEuro(lead.risultato.risparmioLordoAnnuo)}</td>
            <td className="py-2">{lead.statoInvio}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
