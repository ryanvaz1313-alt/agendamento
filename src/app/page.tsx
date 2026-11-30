import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Smartphone,
  Shield,
  Sparkles,
} from "lucide-react";
import { VazLogo } from "@/components/brand/VazLogo";
import { PLANS_CATALOG } from "@/modules/assinaturas/plans";

const FEATURES = [
  {
    icon: CalendarCheck,
    title: "Motor sem conflitos",
    desc: "Validação de expediente da empresa, escala individual, intervalos e lock transacional no PostgreSQL contra double-booking.",
  },
  {
    icon: Smartphone,
    title: "Link público mobile-first",
    desc: "Seu cliente agenda em segundos sem criar conta nem baixar aplicativo.",
  },
  {
    icon: Shield,
    title: "Multiempresa com RLS",
    desc: "Cada empresa possui dados, clientes, agenda e financeiro isolados por Row Level Security e autorização no servidor.",
  },
  {
    icon: Sparkles,
    title: "Gestão completa e PWA",
    desc: "Dashboard, agenda diária/semanal/mensal, clientes, financeiro, relatórios e integração com WhatsApp Cloud API.",
  },
];

export default function LandingPage() {
  const planos = Object.values(PLANS_CATALOG);

  return (
    <div className="min-h-screen bg-white text-zinc-950">
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1 text-xs font-medium text-zinc-700">
            <span className="h-2 w-2 rounded-full bg-blue-600" />
            <span>VAZ Technologies • SaaS de Agendamentos Comerciais</span>
          </div>

          <h1 className="text-4xl font-black tracking-tight text-zinc-950 sm:text-5xl">
            Agendamento online com precisão comercial para o seu negócio.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-zinc-600 sm:text-lg">
            <strong>VAZ Agendamento</strong> organiza horários, equipe,
            clientes e receitas em uma plataforma rápida, multiempresa e
            otimizada para celular.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/cadastro"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <span>Começar agora — é grátis</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/agendar/studio-vaz"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 py-3 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-50"
            >
              <span>Testar página pública</span>
            </Link>
          </div>
        </section>

        <section className="mt-20 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-zinc-200 bg-zinc-50/50 p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-blue-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-bold text-zinc-950">
                  {feat.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </section>

        <section className="mt-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              Estrutura comercial preparada para crescer com sua empresa
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Três planos configuráveis com limites controlados diretamente no
              backend. Valores comerciais definidos posteriormente na plataforma.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {planos.map((plano) => {
              const destaque = plano.codigo === "profissional";
              return (
                <div
                  key={plano.codigo}
                  className={`flex flex-col justify-between rounded-2xl border p-6 ${
                    destaque
                      ? "border-blue-600 bg-zinc-950 text-white"
                      : "border-zinc-200 bg-white text-zinc-950"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold tracking-widest uppercase ${
                          destaque ? "text-blue-400" : "text-blue-600"
                        }`}
                      >
                        {plano.nome}
                      </span>
                      {destaque && (
                        <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          Mais escolhido
                        </span>
                      )}
                    </div>
                    <p
                      className={`mt-2 text-sm ${
                        destaque ? "text-zinc-300" : "text-zinc-600"
                      }`}
                    >
                      {plano.subtitulo}
                    </p>

                    <div className="mt-5">
                      <span
                        className={`text-4xl font-black ${
                          destaque ? "text-white" : "text-zinc-950"
                        }`}
                      >
                        R${plano.precoMensal}
                      </span>
                      <span
                        className={`ml-1 text-sm ${
                          destaque ? "text-zinc-400" : "text-zinc-500"
                        }`}
                      >
                        /mês
                      </span>
                    </div>

                    <ul className="mt-6 space-y-2.5 text-sm">
                      {plano.destaques.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              destaque ? "text-blue-400" : "text-blue-600"
                            }`}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/cadastro"
                    className={`mt-8 inline-flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      destaque
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "border border-zinc-300 bg-white text-zinc-950 hover:bg-zinc-50"
                    }`}
                  >
                    Começar com {plano.nome}
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 bg-zinc-50 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <VazLogo compact />
          <p className="text-xs text-zinc-500">
            VAZ Technologies — VAZ Agendamento. Fuso horário America/Sao_Paulo.
          </p>
        </div>
      </footer>
    </div>
  );
}
