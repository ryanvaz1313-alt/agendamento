"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Check, CircleDollarSign, Plus } from "lucide-react";
import { formatCurrencyBRL } from "@/modules/agendamento/slots";
import { useAgendamentoStore } from "@/modules/agendamento/store";
import {
  STATUS_FINANCEIRO_LABELS,
  type StatusFinanceiro,
} from "@/modules/agendamento/types";
import { calculateFinancialSummary } from "@/modules/relatorios/metrics";

const BADGE_CLASS: Record<StatusFinanceiro, string> = {
  pendente: "bg-amber-100 text-amber-800",
  pago: "bg-emerald-100 text-emerald-800",
  cancelado: "bg-zinc-200 text-zinc-600",
  estornado: "bg-red-100 text-red-800",
};

export default function FinanceiroPage() {
  const {
    today,
    financeiro,
    agendamentos,
    atualizarLancamento,
    adicionarLancamentoManual,
  } = useAgendamentoStore();

  const [statusFiltro, setStatusFiltro] = useState<string>("todos");
  const [dataInicio, setDataInicio] = useState<string>("");
  const [dataFim, setDataFim] = useState<string>("");

  const [showNovo, setShowNovo] = useState(false);
  const [descricao, setDescricao] = useState("");
  const [valorReais, setValorReais] = useState("");

  const filtrados = useMemo(() => {
    return financeiro
      .filter((l) =>
        statusFiltro === "todos" ? true : l.status === statusFiltro
      )
      .filter((l) => (!dataInicio ? true : l.vencimentoEm >= dataInicio))
      .filter((l) => (!dataFim ? true : l.vencimentoEm <= dataFim));
  }, [financeiro, statusFiltro, dataInicio, dataFim]);

  const summary = calculateFinancialSummary(filtrados, agendamentos);

  const handleAddManual = (e: FormEvent) => {
    e.preventDefault();
    const centavos = Math.max(
      0,
      Math.round(Number(valorReais.replace(",", ".")) * 100) || 0
    );
    adicionarLancamentoManual({
      descricao,
      valorCentavos: centavos,
      vencimentoEm: today,
      status: "pago",
    });
    setDescricao("");
    setValorReais("");
    setShowNovo(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Financeiro
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Controle de receitas, valores recebidos, pendências e lançamentos por
            período.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNovo((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span>Registrar receita</span>
        </button>
      </div>

      {showNovo && (
        <form
          onSubmit={handleAddManual}
          className="grid gap-3 rounded-2xl border border-blue-200 bg-white p-5 sm:grid-cols-3"
        >
          <input
            type="text"
            required
            placeholder="Descrição (ex.: Produto capilar)"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Valor (R$)"
            value={valorReais}
            onChange={(e) => setValorReais(e.target.value)}
            className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Salvar recebimento
          </button>
        </form>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Valores recebidos
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {formatCurrencyBRL(summary.totalRecebidoCentavos)}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Valores pendentes
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-700">
            {formatCurrencyBRL(summary.totalPendenteCentavos)}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Atendimentos concluídos
          </p>
          <p className="mt-2 text-2xl font-bold text-zinc-950">
            {summary.atendimentosConcluidos}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Ticket médio recebido
          </p>
          <p className="mt-2 text-2xl font-bold text-blue-600">
            {formatCurrencyBRL(summary.ticketMedioCentavos)}
          </p>
        </div>
      </section>

      <section className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:grid-cols-3">
        <input
          type="date"
          value={dataInicio}
          onChange={(e) => setDataInicio(e.target.value)}
          aria-label="Data inicial"
          className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={dataFim}
          onChange={(e) => setDataFim(e.target.value)}
          aria-label="Data final"
          className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
        />
        <select
          value={statusFiltro}
          onChange={(e) => setStatusFiltro(e.target.value)}
          className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
        >
          <option value="todos">Todos os status</option>
          {(Object.keys(STATUS_FINANCEIRO_LABELS) as StatusFinanceiro[]).map(
            (st) => (
              <option key={st} value={st}>
                {STATUS_FINANCEIRO_LABELS[st]}
              </option>
            )
          )}
        </select>
      </section>

      <section className="space-y-3">
        {filtrados.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
            <CircleDollarSign className="mx-auto h-7 w-7 text-zinc-400" />
            <p className="mt-2 text-sm text-zinc-500">
              Nenhum lançamento financeiro para este filtro.
            </p>
          </div>
        ) : (
          filtrados.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-zinc-950">
                    {item.descricao}
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${BADGE_CLASS[item.status]}`}
                  >
                    {STATUS_FINANCEIRO_LABELS[item.status]}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Data:{" "}
                  {item.vencimentoEm.split("-").reverse().join("/")}
                  {item.formaPagamento
                    ? ` • Forma: ${item.formaPagamento.toUpperCase()}`
                    : ""}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-base font-bold text-zinc-950">
                  {formatCurrencyBRL(item.valorCentavos)}
                </span>
                {item.status === "pendente" && (
                  <button
                    type="button"
                    onClick={() => atualizarLancamento(item.id, "pago", "pix")}
                    className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Baixar (PIX)</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
