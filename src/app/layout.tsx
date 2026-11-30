import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { DemoBanner } from "@/components/DemoBanner";
import { Navbar } from "@/components/Navbar";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getDateStringFromIso } from "@/modules/agendamento/slots";
import { AgendamentoProvider } from "@/modules/agendamento/store";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "VAZ Agendamento | Plataforma SaaS de Agendamentos Online",
    template: "%s | VAZ Agendamento",
  },
  description:
    "VAZ Agendamento — SaaS multiempresa de agendamentos online para salões, barbearias, clínicas de estética e profissionais.",
};

export const viewport: Viewport = {
  themeColor: "#2563EB",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const supabaseConfigured = isSupabaseConfigured();
  const initialToday = getDateStringFromIso(new Date().toISOString());

  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full bg-zinc-50 font-sans text-zinc-950">
        <AgendamentoProvider initialToday={initialToday}>
          <Navbar />
          <DemoBanner supabaseConfigured={supabaseConfigured} />
          {children}
        </AgendamentoProvider>
      </body>
    </html>
  );
}
