import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DemoBanner } from "@/components/DemoBanner";
import { Navbar } from "@/components/Navbar";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getDateStringFromIso } from "@/modules/agendamento/slots";
import { AgendamentoProvider } from "@/modules/agendamento/store";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AgendaFácil | Sistema de Agendamento de Serviços",
    template: "%s | AgendaFácil",
  },
  description:
    "Plataforma de agendamento online com hora marcada para clínicas, barbearias, salões e estética.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const supabaseConfigured = isSupabaseConfigured();
  const initialToday = getDateStringFromIso(new Date().toISOString());

  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full font-sans text-stone-900">
        <AgendamentoProvider initialToday={initialToday}>
          <Navbar />
          <DemoBanner supabaseConfigured={supabaseConfigured} />
          <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
            {children}
          </main>
        </AgendamentoProvider>
      </body>
    </html>
  );
}
