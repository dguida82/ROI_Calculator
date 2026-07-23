import { Document, Page, View, Text, StyleSheet, renderToStream } from "@react-pdf/renderer";
import type { ROIInput, ROIResult } from "../schema";

const CVA_RED = "#B41B14";
const CVA_INK = "#243238";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 12, color: CVA_INK },
  title: { fontSize: 20, marginBottom: 4, color: CVA_RED },
  subtitle: { fontSize: 12, marginBottom: 20 },
  sectionTitle: { fontSize: 14, marginTop: 16, marginBottom: 8, color: CVA_RED },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  label: { color: CVA_INK },
  value: { fontWeight: 700 },
  sintesi: { marginTop: 20, fontSize: 13, lineHeight: 1.4 },
  disclaimer: { marginTop: 30, fontSize: 9, color: "#666666" },
});

const NOMI_REPARTO_LEGGIBILI: Record<ROIInput["reparto"], string> = {
  amministrazione: "Amministrazione",
  vendite: "Vendite/Commerciale",
  assistenza_clienti: "Assistenza clienti",
  it_tecnico: "IT/Tecnico",
  marketing: "Marketing",
  altro: "Altro",
};

function formattaEuro(valore: number): string {
  return `${Math.round(valore).toLocaleString("it-IT")}€`;
}

export function ReportDocument({ input, risultato }: { input: ROIInput; risultato: ROIResult }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Report ROI — AI Coworker</Text>
        <Text style={styles.subtitle}>
          Stima di risparmio per {NOMI_REPARTO_LEGGIBILI[input.reparto]}
        </Text>

        <Text style={styles.sectionTitle}>I tuoi dati</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Dipendenti coinvolti</Text>
          <Text style={styles.value}>{input.numeroDipendenti}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Ore settimanali su task ripetitivi (per dipendente)</Text>
          <Text style={styles.value}>{input.oreSettimanaliRipetitive}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Costo orario medio</Text>
          <Text style={styles.value}>{formattaEuro(input.costoOrarioMedio)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Automazione stimata</Text>
          <Text style={styles.value}>{input.percentualeAutomazione}%</Text>
        </View>

        <Text style={styles.sectionTitle}>Risultato stimato</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Ore risparmiate a settimana</Text>
          <Text style={styles.value}>{risultato.oreRisparmiateSettimana.toFixed(1)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Ore risparmiate all'anno</Text>
          <Text style={styles.value}>{risultato.oreRisparmiateAnno.toFixed(0)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Risparmio lordo annuo</Text>
          <Text style={styles.value}>{formattaEuro(risultato.risparmioLordoAnnuo)}</Text>
        </View>
        {risultato.risparmioNettoAnnuo !== undefined && (
          <View style={styles.row}>
            <Text style={styles.label}>Risparmio netto annuo (dopo costo AI)</Text>
            <Text style={styles.value}>{formattaEuro(risultato.risparmioNettoAnnuo)}</Text>
          </View>
        )}
        {risultato.periodoPaybackMesi !== undefined && (
          <View style={styles.row}>
            <Text style={styles.label}>Tempo di rientro dell'investimento</Text>
            <Text style={styles.value}>{risultato.periodoPaybackMesi.toFixed(1)} mesi</Text>
          </View>
        )}

        <Text style={styles.sintesi}>{risultato.fraseSintesi}</Text>

        <Text style={styles.disclaimer}>
          Stima indicativa basata sui dati inseriti, non vincolante. Contatta CVA per
          un&apos;analisi personalizzata — www.cvaweb.it
        </Text>
      </Page>
    </Document>
  );
}

export async function renderReportPdf(input: ROIInput, risultato: ROIResult): Promise<Buffer> {
  const stream = await renderToStream(<ReportDocument input={input} risultato={risultato} />);
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}
