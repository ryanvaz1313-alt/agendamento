"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck,
  CalendarClock,
  CircleDollarSign,
  Clock,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import {
  formatCurrencyBRL,
  formatHourFromIso,
  getDateStringFromIso,
} from "@/modules/agendamento/slots";
import { useAgendamentoStore } from "@/modules/agendamento/store";
import { STATUS_LABELS } from "@/modules/agendamento/types";
import { calculateDashboardMetrics } from "@/modules/relatorios/metrics";

export default function DashboardPage() {
  const {
    today,
    estabelecimento,
    servicos,
    profissionais,
    clientes,
    agendamentos,
  } = useAgendamentoStore();

  const metrics = calculateDashboardMetrics(today, agendamentos, clientes);

  const proximosAtendimentos = agendamentos
    .filter(
      (ag) =>
        getDateStringFromIso(ag.inicio) >= today &&
        (ag.status === "pendente" ||
          ag.status === "confirmado" ||
          ag.status === "em_atendimento")
    )
    .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))
    .slice(0, 6);

  const cards = [
    {
      label: "Agendamentos de hoje",
      value: String(metrics.hojeTotal),
      sub: today.split("-").reverse().join("/"),
      icon: CalendarCheck,
    },
    {
      label: "Pendentes",
      value: String(metrics.pendentes),
      sub: "Aguardando confirmação",
      icon: Clock,
    },
    {
      label: "Cancelamentos",
      value: String(metrics.cancelamentos),
      sub: "No histórico registrado",
      icon: XCircle,
    },
    {
      label: "Total de clientes",
      value: String(metrics.totalClientes),
      sub: "Base cadastrada",
      icon: Users,
    },
    {
      label: "Faturamento estimado hoje",
      value: formatCurrencyBRL(metrics.faturamentoEstimadoHojeCentavos),
      sub: "Atendimentos ativos do dia",
      icon: CircleDollarSign,
    },
    {
      label: "Taxa de confirmação",
      value: `${metrics.taxaConfirmacaoPercent}%`,
      sub: "Confirmados e concluídos",
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Visão executiva de <strong>{estabelecimento.nome}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/agendar/${estabelecimento.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            <span>Link público</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link
            href="/agenda"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <CalendarClock className="h-4 w-4" />
            <span>Gerenciar agenda</span>
          </Link>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-zinc-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-zinc-950">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-zinc-500">{card.sub}</p>
            </div>
          );
        })}
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-zinc-950">
              Próximos atendimentos
            </h2>
            <p className="text-xs text-zinc-500">
              Ordem cronológica dos horários ativos
            </p>
          </div>
          <Link
            href="/agenda"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Abrir agenda completa
          </Link>
        </div>

        {proximosAtendimentos.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-200 p-8 text-center text-sm text-zinc-500">
            Nenhum atendimento futuro agendado no momento.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {proximosAtendimentos.map((ag) => {
              const prof = profissionais.find((p) => p.id === ag.profissionalId);
              const serv = servicos.find((s) => s.id === ag.servicoId);
              const dataBr = getDateStringFromIso(ag.inicio)
                .split("-")
                .reverse()
                .join("/");

              return (
                <div
                  key={ag.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-zinc-100 px-3 py-1.5 text-center">
                      <p className="text-xs font-bold text-zinc-950">
                        {formatHourFromIso(ag.inicio)}
                      </p>
                      <p className="text-[10px] text-zinc-500">{dataBr}</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-zinc-950">
                        {ag.clienteNome}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {serv?.nome ?? "Serviço"} • {prof?.nome ?? "Equipe"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-zinc-900">
                      {formatCurrencyBRL(ag.valorCentavos)}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      {STATUS_LABELS[ag.status]}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
