"use client";

import { useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import {
  formatCurrencyBRL,
  getDateStringFromIso,
} from "@/modules/agendamento/slots";
import { useAgendamentoStore } from "@/modules/agendamento/store";
import { calculateReportMetrics } from "@/modules/relatorios/metrics";

export default function RelatoriosPage() {
  const { agendamentos, servicos, profissionais } = useAgendamentoStore();
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const filtrados = useMemo(() => {
    return agendamentos.filter((ag) => {
      const dateStr = getDateStringFromIso(ag.inicio);
      if (dataInicio && dateStr < dataInicio) return false;
      if (dataFim && dateStr > dataFim) return false;
      return true;
    });
  }, [agendamentos, dataInicio, dataFim]);

  const report = useMemo(
    () => calculateReportMetrics(filtrados, servicos, profissionais),
    [filtrados, servicos, profissionais]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Relatórios
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Desempenho por período, serviços mais procurados, equipe e
            recorrência.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
            aria-label="Início do período"
            className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={dataFim}
            onChange={(e) => setDataFim(e.target.value)}
            aria-label="Fim do período"
            className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Total de agendamentos
          </p>
          <p className="mt-2 text-2xl font-bold text-zinc-950">
            {report.totalAgendamentos}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Taxa de cancelamento
          </p>
          <p className="mt-2 text-2xl font-bold text-zinc-950">
            {report.taxaCancelamentoPercent}%
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Clientes recorrentes (2+ visitas)
          </p>
          <p className="mt-2 text-2xl font-bold text-blue-600">
            {report.clientesRecorrentes}
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-zinc-950">
            <BarChart3 className="h-4 w-4 text-blue-600" />
            Serviços mais procurados
          </h2>
          {report.servicosMaisProcurados.length === 0 ? (
            <p className="text-sm text-zinc-500">Sem dados no período.</p>
          ) : (
            <div className="space-y-3">
              {report.servicosMaisProcurados.map((item) => (
                <div
                  key={item.servicoId}
                  className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-zinc-950">{item.nome}</p>
                    <p className="text-xs text-zinc-500">
                      {item.quantidade} agendamento(s)
                    </p>
                  </div>
                  <span className="font-bold text-zinc-950">
                    {formatCurrencyBRL(item.receitaCentavos)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <h2 className="mb-4 text-base font-bold text-zinc-950">
            Profissionais com mais atendimentos
          </h2>
          {report.profissionaisRanking.length === 0 ? (
            <p className="text-sm text-zinc-500">Sem dados no período.</p>
          ) : (
            <div className="space-y-3">
              {report.profissionaisRanking.map((item) => (
                <div
                  key={item.profissionalId}
                  className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-zinc-950">{item.nome}</p>
                    <p className="text-xs text-zinc-500">
                      {item.atendimentos} atendimento(s)
                    </p>
                  </div>
                  <span className="font-bold text-blue-600">
                    {formatCurrencyBRL(item.receitaCentavos)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
