"use client";

import { useState, type FormEvent } from "react";
import { Clock, Plus, UserCheck } from "lucide-react";
import { useAgendamentoStore } from "@/modules/agendamento/store";
import { DIAS_SEMANA_CURTO } from "@/modules/agendamento/types";
import {
  PLANS_CATALOG,
  canAddActiveProfessional,
} from "@/modules/assinaturas/plans";

export default function ProfissionaisPage() {
  const {
    estabelecimento,
    profissionais,
    servicos,
    disponibilidades,
    salvarProfissional,
    alternarProfissionalAtivo,
    salvarDisponibilidadeProfissional,
  } = useAgendamentoStore();

  const [showForm, setShowForm] = useState(false);
  const [nome, setNome] = useState("");
  const [especialidade, setEspecialidade] = useState("");
  const [fotoUrl, setFotoUrl] = useState("");
  const [corAgenda, setCorAgenda] = useState("#2563EB");
  const [servicosMarcados, setServicosMarcados] = useState<string[]>(
    servicos.slice(0, 2).map((s) => s.id)
  );
  const [erro, setErro] = useState<string | null>(null);
  const [editHorariosProfId, setEditHorariosProfId] = useState<string | null>(
    null
  );

  const planoAtual = PLANS_CATALOG[estabelecimento.planoCodigo];
  const ativosCount = profissionais.filter((p) => p.ativo).length;
  const podeAdicionar = canAddActiveProfessional(
    estabelecimento.planoCodigo,
    ativosCount
  );

  const toggleServico = (id: string) => {
    setServicosMarcados((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErro(null);
    try {
      salvarProfissional({
        nome,
        especialidade,
        fotoUrl: fotoUrl.trim() || undefined,
        corAgenda,
        ativo: true,
        servicoIds: servicosMarcados,
      });
      setNome("");
      setEspecialidade("");
      setFotoUrl("");
      setShowForm(false);
    } catch (err) {
      setErro(
        err instanceof Error ? err.message : "Erro ao cadastrar profissional."
      );
    }
  };

  const handleToggleAtivo = (id: string) => {
    setErro(null);
    try {
      alternarProfissionalAtivo(id);
    } catch (err) {
      setErro(
        err instanceof Error ? err.message : "Erro ao atualizar status."
      );
    }
  };

  const handleToggleDia = (profId: string, diaSemana: 0 | 1 | 2 | 3 | 4 | 5 | 6) => {
    const atuais = disponibilidades.filter((d) => d.profissionalId === profId);
    const existe = atuais.find((d) => d.diaSemana === diaSemana);
    const atualizadas = existe
      ? atuais.map((d) =>
          d.diaSemana === diaSemana ? { ...d, ativo: !d.ativo } : d
        )
      : [
          ...atuais,
          {
            id: `disp-${profId}-${diaSemana}`,
            profissionalId: profId,
            diaSemana,
            horaInicio: "09:00",
            horaFim: "18:00",
            intervaloInicio: "12:00",
            intervaloFim: "13:00",
            ativo: true,
          },
        ];
    salvarDisponibilidadeProfissional(profId, atualizadas);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Profissionais
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Equipe ativa: <strong>{ativosCount}</strong> de{" "}
            <strong>{planoAtual.limiteProfissionais}</strong> permitidos no
            plano {planoAtual.nome}.
          </p>
        </div>

        <button
          type="button"
          disabled={!podeAdicionar}
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
        >
          <Plus className="h-4 w-4" />
          <span>Novo profissional</span>
        </button>
      </div>

      {erro && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {erro}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-5"
        >
          <h2 className="text-sm font-bold text-zinc-950">
            Cadastrar profissional
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              placeholder="Nome completo"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Especialidade"
              value={especialidade}
              onChange={(e) => setEspecialidade(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="url"
              placeholder="URL da foto (opcional)"
              value={fotoUrl}
              onChange={(e) => setFotoUrl(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <div className="flex items-center gap-2 rounded-xl border border-zinc-300 px-3 py-2">
              <span className="text-xs text-zinc-600">Cor:</span>
              <input
                type="color"
                value={corAgenda}
                onChange={(e) => setCorAgenda(e.target.value)}
                className="h-6 w-10 cursor-pointer border-0 bg-transparent"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-zinc-700">
              Serviços realizados:
            </p>
            <div className="flex flex-wrap gap-2">
              {servicos.map((s) => (
                <label
                  key={s.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={servicosMarcados.includes(s.id)}
                    onChange={() => toggleServico(s.id)}
                  />
                  <span>{s.nome}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Salvar profissional
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {profissionais.map((prof) => {
          const regras = disponibilidades.filter(
            (d) => d.profissionalId === prof.id
          );
          const servicosProf = servicos.filter((s) =>
            prof.servicoIds.includes(s.id)
          );

          return (
            <article
              key={prof.id}
              className={`rounded-2xl border bg-white p-5 ${
                prof.ativo ? "border-zinc-200" : "border-zinc-200 opacity-65"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {prof.fotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={prof.fotoUrl}
                      alt={prof.nome}
                      className="h-11 w-11 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ backgroundColor: prof.corAgenda }}
                    >
                      {prof.nome.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h2 className="text-base font-bold text-zinc-950">
                      {prof.nome}
                    </h2>
                    <p className="text-xs text-zinc-500">
                      {prof.especialidade}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleAtivo(prof.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    prof.ativo
                      ? "bg-blue-50 text-blue-700"
                      : "bg-zinc-200 text-zinc-600"
                  }`}
                >
                  {prof.ativo ? "Ativo" : "Inativo"}
                </button>
              </div>

              <div className="mt-4 space-y-2 border-t border-zinc-100 pt-3 text-xs">
                <p className="flex items-center gap-1.5 font-medium text-zinc-700">
                  <UserCheck className="h-3.5 w-3.5 text-blue-600" />
                  Serviços: {servicosProf.map((s) => s.nome).join(", ") || "—"}
                </p>

                <div className="flex items-center justify-between pt-1">
                  <span className="inline-flex items-center gap-1 text-zinc-500">
                    <Clock className="h-3.5 w-3.5" />
                    {regras.filter((r) => r.ativo).length} dias ativos/semana
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditHorariosProfId(
                        editHorariosProfId === prof.id ? null : prof.id
                      )
                    }
                    className="font-semibold text-blue-600 hover:underline"
                  >
                    {editHorariosProfId === prof.id
                      ? "Fechar escala"
                      : "Configurar dias"}
                  </button>
                </div>

                {editHorariosProfId === prof.id && (
                  <div className="mt-3 flex flex-wrap gap-1.5 rounded-xl bg-zinc-50 p-3">
                    {([0, 1, 2, 3, 4, 5, 6] as const).map((dia) => {
                      const ativoDia = regras.some(
                        (r) => r.diaSemana === dia && r.ativo
                      );
                      return (
                        <button
                          key={dia}
                          type="button"
                          onClick={() => handleToggleDia(prof.id, dia)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            ativoDia
                              ? "bg-blue-600 text-white"
                              : "border border-zinc-300 bg-white text-zinc-500"
                          }`}
                        >
                          {DIAS_SEMANA_CURTO[dia]}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
