"use client";

import { Clock, Scissors, Users } from "lucide-react";
import { formatCurrencyBRL, formatDuration } from "@/modules/agendamento/slots";
import { useAgendamentoStore } from "@/modules/agendamento/store";
import { DIAS_SEMANA_LABELS } from "@/modules/agendamento/types";

export default function ServicosPage() {
  const { servicos, profissionais, disponibilidades } = useAgendamentoStore();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Serviços e Equipe
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Catálogo de serviços com duração, intervalo de preparo e grade semanal
          dos profissionais.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900">
          <Scissors className="h-5 w-5 text-teal-700" />
          Catálogo de serviços
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {servicos.map((serv) => {
            const habilitados = profissionais.filter((p) =>
              p.servicoIds.includes(serv.id)
            );
            return (
              <div
                key={serv.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-stone-900">
                      {serv.nome}
                    </h3>
                    <span className="text-sm font-bold text-teal-800">
                      {formatCurrencyBRL(serv.precoCentavos)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-stone-600">
                    {serv.descricao}
                  </p>
                </div>

                <div className="mt-4 space-y-2 border-t border-stone-100 pt-3 text-xs text-stone-500">
                  <p className="flex items-center gap-1.5 font-medium text-stone-700">
                    <Clock className="h-3.5 w-3.5 text-teal-700" />
                    Duração: {formatDuration(serv.duracaoMinutos)}
                    {serv.bufferMinutos > 0
                      ? ` (+${serv.bufferMinutos} min preparo)`
                      : ""}
                  </p>
                  <p>
                    Atendido por:{" "}
                    {habilitados.map((p) => p.nome).join(", ") || "Nenhum"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900">
          <Users className="h-5 w-5 text-teal-700" />
          Profissionais e horários de atendimento
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {profissionais.map((prof) => {
            const regras = disponibilidades
              .filter((d) => d.profissionalId === prof.id && d.ativo)
              .sort((a, b) => a.diaSemana - b.diaSemana);

            return (
              <div
                key={prof.id}
                className="rounded-2xl border border-stone-200 bg-white p-5"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: prof.corAgenda }}
                  />
                  <div>
                    <h3 className="text-base font-semibold text-stone-900">
                      {prof.nome}
                    </h3>
                    <p className="text-xs text-stone-500">
                      {prof.especialidade}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-stone-100 pt-3 text-xs text-stone-600">
                  {regras.map((regra) => (
                    <div
                      key={regra.id}
                      className="flex items-center justify-between"
                    >
                      <span>{DIAS_SEMANA_LABELS[regra.diaSemana]}</span>
                      <span className="font-medium text-stone-800">
                        {regra.horaInicio} – {regra.horaFim}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
