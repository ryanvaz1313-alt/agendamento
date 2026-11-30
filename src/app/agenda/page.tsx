"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus, RotateCcw } from "lucide-react";
import {
  formatCurrencyBRL,
  formatHourFromIso,
  getDateStringFromIso,
} from "@/modules/agendamento/slots";
import { useAgendamentoStore } from "@/modules/agendamento/store";
import {
  STATUS_LABELS,
  type StatusAgendamento,
} from "@/modules/agendamento/types";

const STATUS_BADGE_CLASSES: Record<StatusAgendamento, string> = {
  pendente: "bg-amber-100 text-amber-800",
  confirmado: "bg-teal-100 text-teal-800",
  em_atendimento: "bg-sky-100 text-sky-800",
  concluido: "bg-emerald-100 text-emerald-800",
  cancelado: "bg-stone-200 text-stone-600",
  nao_compareceu: "bg-rose-100 text-rose-800",
};

export default function AgendaPage() {
  const {
    today,
    servicos,
    profissionais,
    agendamentos,
    atualizarStatus,
    resetarDemo,
  } = useAgendamentoStore();

  const [dataFiltro, setDataFiltro] = useState<string>(today);
  const [profissionalFiltro, setProfissionalFiltro] = useState<string>("todos");
  const [statusFiltro, setStatusFiltro] = useState<string>("todos");

  const agendamentosFiltrados = useMemo(() => {
    return agendamentos
      .filter((ag) => getDateStringFromIso(ag.inicio) === dataFiltro)
      .filter((ag) =>
        profissionalFiltro === "todos"
          ? true
          : ag.profissionalId === profissionalFiltro
      )
      .filter((ag) =>
        statusFiltro === "todos" ? true : ag.status === statusFiltro
      )
      .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio));
  }, [agendamentos, dataFiltro, profissionalFiltro, statusFiltro]);

  const ativosDoDia = agendamentos.filter(
    (ag) =>
      getDateStringFromIso(ag.inicio) === dataFiltro &&
      ag.status !== "cancelado"
  );

  const receitaPrevista = ativosDoDia.reduce(
    (sum, item) => sum + item.valorCentavos,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Agenda do dia
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Acompanhe horários marcados, atualize status e controle atendimentos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetarDemo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restaurar demo</span>
          </button>
          <Link
            href="/agendar"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            <span>Novo agendamento</span>
          </Link>
        </div>
      </div>

      <section className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="dataFiltro"
            className="mb-1 block text-xs font-medium text-stone-600"
          >
            Data
          </label>
          <input
            id="dataFiltro"
            type="date"
            value={dataFiltro}
            onChange={(e) => setDataFiltro(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="profFiltro"
            className="mb-1 block text-xs font-medium text-stone-600"
          >
            Profissional
          </label>
          <select
            id="profFiltro"
            value={profissionalFiltro}
            onChange={(e) => setProfissionalFiltro(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
          >
            <option value="todos">Todos os profissionais</option>
            {profissionais.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="statusFiltro"
            className="mb-1 block text-xs font-medium text-stone-600"
          >
            Status
          </label>
          <select
            id="statusFiltro"
            value={statusFiltro}
            onChange={(e) => setStatusFiltro(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
          >
            <option value="todos">Todos os status</option>
            {(Object.keys(STATUS_LABELS) as StatusAgendamento[]).map((st) => (
              <option key={st} value={st}>
                {STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">
            Atendimentos ativos na data
          </p>
          <p className="mt-1 text-2xl font-bold text-stone-900">
            {ativosDoDia.length}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">Concluídos</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {ativosDoDia.filter((a) => a.status === "concluido").length}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">
            Receita prevista na data
          </p>
          <p className="mt-1 text-2xl font-bold text-stone-900">
            {formatCurrencyBRL(receitaPrevista)}
          </p>
        </div>
      </section>

      <section className="space-y-3">
        {agendamentosFiltrados.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
            Nenhum agendamento encontrado para os filtros selecionados.
          </div>
        ) : (
          agendamentosFiltrados.map((ag) => {
            const prof = profissionais.find((p) => p.id === ag.profissionalId);
            const serv = servicos.find((s) => s.id === ag.servicoId);

            return (
              <article
                key={ag.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-stone-100 px-3 py-2 text-center">
                    <p className="text-sm font-bold text-stone-900">
                      {formatHourFromIso(ag.inicio)}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      até {formatHourFromIso(ag.fim)}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-stone-900">
                        {ag.clienteNome}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[ag.status]}`}
                      >
                        {STATUS_LABELS[ag.status]}
                      </span>
                    </div>
                    <p className="text-sm text-stone-600">
                      {serv?.nome ?? "Serviço"} •{" "}
                      <span className="font-medium text-stone-800">
                        {prof?.nome ?? "Profissional"}
                      </span>{" "}
                      • {formatCurrencyBRL(ag.valorCentavos)}
                    </p>
                    <p className="text-xs text-stone-500">
                      Tel: {ag.clienteTelefone}
                      {ag.observacoes ? ` • Obs: ${ag.observacoes}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {ag.status === "pendente" && (
                    <button
                      type="button"
                      onClick={() => atualizarStatus(ag.id, "confirmado")}
                      className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800"
                    >
                      Confirmar
                    </button>
                  )}
                  {(ag.status === "pendente" || ag.status === "confirmado") && (
                    <button
                      type="button"
                      onClick={() => atualizarStatus(ag.id, "em_atendimento")}
                      className="rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-800"
                    >
                      Iniciar
                    </button>
                  )}
                  {ag.status === "em_atendimento" && (
                    <button
                      type="button"
                      onClick={() => atualizarStatus(ag.id, "concluido")}
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                    >
                      Concluir
                    </button>
                  )}
                  {ag.status !== "cancelado" && ag.status !== "concluido" && (
                    <button
                      type="button"
                      onClick={() => atualizarStatus(ag.id, "cancelado")}
                      className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
