import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const lora = Lora({ subsets: ["latin"], variable: "--font-lora" });

export const metadata: Metadata = {
  title: "Calcolatore ROI AI Coworker | CVA",
  description:
    "Scopri quanto puoi risparmiare introducendo un AI coworker nei tuoi processi aziendali.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body className={`${inter.variable} ${lora.variable} font-sans bg-white text-cva-ink`}>
        {children}
      </body>
    </html>
  );
}
