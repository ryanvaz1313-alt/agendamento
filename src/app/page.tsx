"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Clock,
  MapPin,
  Phone,
  Scissors,
  Users,
} from "lucide-react";
import {
  formatCurrencyBRL,
  formatHourFromIso,
  getDateStringFromIso,
} from "@/modules/agendamento/slots";
import { useAgendamentoStore } from "@/modules/agendamento/store";
import { STATUS_LABELS } from "@/modules/agendamento/types";

export default function HomePage() {
  const {
    today,
    estabelecimento,
    servicos,
    profissionais,
    agendamentos,
  } = useAgendamentoStore();

  const agendamentosHoje = agendamentos
    .filter(
      (ag) =>
        getDateStringFromIso(ag.inicio) === today && ag.status !== "cancelado"
    )
    .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio));

  const receitaHojeCentavos = agendamentosHoje.reduce(
    (total, item) => total + item.valorCentavos,
    0
  );

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
              <CalendarCheck className="h-3.5 w-3.5" />
              {estabelecimento.nome}
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              Agendamento online simples para seus clientes e agenda organizada
              para sua equipe.
            </h1>
            <p className="text-sm leading-relaxed text-stone-600 sm:text-base">
              Estrutura inicial pronta para evoluir com autenticação e banco
              PostgreSQL no Supabase. Teste agora a reserva de horários com
              detecção automática de conflitos e acompanhe os atendimentos do
              dia.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-stone-500 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-teal-700" />
                {estabelecimento.endereco}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-teal-700" />
                {estabelecimento.telefone}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <Link
              href="/agendar"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              <span>Novo agendamento</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/agenda"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              <CalendarDays className="h-4 w-4" />
              <span>Abrir agenda do dia</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium uppercase tracking-wide">
              Atendimentos hoje
            </span>
            <CalendarDays className="h-4 w-4 text-teal-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-900">
            {agendamentosHoje.length}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Ativos para {today.split("-").reverse().join("/")}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium uppercase tracking-wide">
              Receita prevista
            </span>
            <Clock className="h-4 w-4 text-teal-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-900">
            {formatCurrencyBRL(receitaHojeCentavos)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Somente agendamentos não cancelados
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium uppercase tracking-wide">
              Serviços ativos
            </span>
            <Scissors className="h-4 w-4 text-teal-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-900">
            {servicos.filter((s) => s.ativo).length}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Catálogo configurado com duração e preço
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium uppercase tracking-wide">
              Profissionais
            </span>
            <Users className="h-4 w-4 text-teal-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-900">
            {profissionais.filter((p) => p.ativo).length}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Escalas semanais e pausas definidas
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">
              Próximos horários de hoje
            </h2>
            <p className="text-xs text-stone-500">
              Resumo rápido dos atendimentos cadastrados para hoje
            </p>
          </div>
          <Link
            href="/agenda"
            className="text-sm font-medium text-teal-700 hover:underline"
          >
            Gerenciar todos
          </Link>
        </div>

        {agendamentosHoje.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-200 p-6 text-center text-sm text-stone-500">
            Nenhum agendamento ativo para hoje.
          </p>
        ) : (
          <div className="divide-y divide-stone-100">
            {agendamentosHoje.slice(0, 5).map((ag) => {
              const prof = profissionais.find((p) => p.id === ag.profissionalId);
              const serv = servicos.find((s) => s.id === ag.servicoId);

              return (
                <div
                  key={ag.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-800">
                      {formatHourFromIso(ag.inicio)} – {formatHourFromIso(ag.fim)}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-stone-900">
                        {ag.clienteNome}
                      </p>
                      <p className="text-xs text-stone-500">
                        {serv?.nome ?? "Serviço"} • {prof?.nome ?? "Profissional"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-stone-700">
                      {formatCurrencyBRL(ag.valorCentavos)}
                    </span>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">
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
