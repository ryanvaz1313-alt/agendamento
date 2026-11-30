"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Ban,
  CalendarDays,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  addDaysToDateString,
  buildSaoPauloIso,
  formatCurrencyBRL,
  formatHourFromIso,
  generateAvailableSlots,
  getDateStringFromIso,
} from "@/modules/agendamento/slots";
import { useAgendamentoStore } from "@/modules/agendamento/store";
import {
  STATUS_LABELS,
  type StatusAgendamento,
} from "@/modules/agendamento/types";

const STATUS_BADGE: Record<StatusAgendamento, string> = {
  pendente: "bg-amber-100 text-amber-800",
  confirmado: "bg-blue-100 text-blue-800",
  em_atendimento: "bg-zinc-900 text-white",
  concluido: "bg-emerald-100 text-emerald-800",
  cancelado: "bg-zinc-200 text-zinc-600",
  nao_compareceu: "bg-red-100 text-red-800",
};

type ViewMode = "dia" | "semana" | "mes";

export default function AgendaDashboardPage() {
  const {
    today,
    estabelecimento,
    horariosEstabelecimento,
    servicos,
    profissionais,
    disponibilidades,
    bloqueios,
    agendamentos,
    criarAgendamento,
    remarcarAgendamento,
    atualizarStatus,
    adicionarBloqueio,
    removerBloqueio,
    resetarDemo,
  } = useAgendamentoStore();

  const [viewMode, setViewMode] = useState<ViewMode>("dia");
  const [dataRef, setDataRef] = useState<string>(today);
  const [profFiltro, setProfFiltro] = useState<string>("todos");
  const [statusFiltro, setStatusFiltro] = useState<string>("todos");

  // Modal/painel Novo Agendamento Interno
  const [showNovo, setShowNovo] = useState(false);
  const [novoServicoId, setNovoServicoId] = useState(servicos[0]?.id ?? "");
  const [novoProfId, setNovoProfId] = useState(profissionais[0]?.id ?? "");
  const [novaData, setNovaData] = useState(today);
  const [novaHora, setNovaHora] = useState("");
  const [novoClienteNome, setNovoClienteNome] = useState("");
  const [novoClienteTel, setNovoClienteTel] = useState("");
  const [novoErro, setNovoErro] = useState<string | null>(null);

  // Modal/painel Bloqueio de Horário
  const [showBloqueio, setShowBloqueio] = useState(false);
  const [bloqProfId, setBloqProfId] = useState(profissionais[0]?.id ?? "");
  const [bloqData, setBloqData] = useState(today);
  const [bloqInicio, setBloqInicio] = useState("13:00");
  const [bloqFim, setBloqFim] = useState("14:00");
  const [bloqMotivo, setBloqMotivo] = useState("");

  // Remarcação rápida
  const [remarcarId, setRemarcarId] = useState<string | null>(null);
  const [remarcarData, setRemarcarData] = useState(today);
  const [remarcarHora, setRemarcarHora] = useState("");
  const [remarcarErro, setRemarcarErro] = useState<string | null>(null);

  const servicoNovoObj = servicos.find((s) => s.id === novoServicoId);
  const slotsNovo = useMemo(() => {
    if (!servicoNovoObj || !novoProfId || !novaData) return [];
    return generateAvailableSlots({
      date: novaData,
      profissionalId: novoProfId,
      servico: servicoNovoObj,
      disponibilidades,
      horariosEstabelecimento,
      agendamentos,
      bloqueios,
      stepMinutes: estabelecimento.intervaloGradeMinutos,
    });
  }, [
    servicoNovoObj,
    novoProfId,
    novaData,
    disponibilidades,
    horariosEstabelecimento,
    agendamentos,
    bloqueios,
    estabelecimento.intervaloGradeMinutos,
  ]);

  const datasVisiveis = useMemo(() => {
    if (viewMode === "dia") return [dataRef];
    if (viewMode === "semana") {
      return Array.from({ length: 7 }, (_, i) =>
        addDaysToDateString(dataRef, i)
      );
    }
    const prefix = dataRef.slice(0, 7);
    return Array.from({ length: 31 }, (_, i) => `${prefix}-${String(i + 1).padStart(2, "0")}`);
  }, [viewMode, dataRef]);

  const agendamentosFiltrados = useMemo(() => {
    const allowedDates = new Set(datasVisiveis);
    return agendamentos
      .filter((ag) => {
        const agDate = getDateStringFromIso(ag.inicio);
        return viewMode === "mes"
          ? agDate.startsWith(dataRef.slice(0, 7))
          : allowedDates.has(agDate);
      })
      .filter((ag) =>
        profFiltro === "todos" ? true : ag.profissionalId === profFiltro
      )
      .filter((ag) =>
        statusFiltro === "todos" ? true : ag.status === statusFiltro
      )
      .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio));
  }, [
    agendamentos,
    datasVisiveis,
    viewMode,
    dataRef,
    profFiltro,
    statusFiltro,
  ]);

  const handleCriarInterno = (e: FormEvent) => {
    e.preventDefault();
    setNovoErro(null);
    if (!novaHora) {
      setNovoErro("Selecione um horário disponível.");
      return;
    }
    try {
      criarAgendamento({
        profissionalId: novoProfId,
        servicoId: novoServicoId,
        date: novaData,
        hora: novaHora,
        clienteNome: novoClienteNome,
        clienteTelefone: novoClienteTel,
        origem: "recepcao",
      });
      setShowNovo(false);
      setNovaHora("");
      setNovoClienteNome("");
      setNovoClienteTel("");
    } catch (err) {
      setNovoErro(err instanceof Error ? err.message : "Erro ao agendar.");
    }
  };

  const handleCriarBloqueio = (e: FormEvent) => {
    e.preventDefault();
    adicionarBloqueio({
      profissionalId: bloqProfId,
      inicio: buildSaoPauloIso(bloqData, bloqInicio),
      fim: buildSaoPauloIso(bloqData, bloqFim),
      motivo: bloqMotivo.trim() || "Horário bloqueado",
    });
    setShowBloqueio(false);
    setBloqMotivo("");
  };

  const handleConfirmarRemarcacao = (id: string) => {
    setRemarcarErro(null);
    if (!remarcarHora) {
      setRemarcarErro("Informe o novo horário (HH:mm).");
      return;
    }
    try {
      remarcarAgendamento(id, remarcarData, remarcarHora);
      setRemarcarId(null);
      setRemarcarHora("");
    } catch (err) {
      setRemarcarErro(
        err instanceof Error ? err.message : "Conflito ao remarcar."
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Agenda
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Visualização diária, semanal e mensal com criação, remarcação e
            bloqueios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetarDemo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restaurar demo</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowBloqueio((v) => !v);
              setShowNovo(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            <Ban className="h-3.5 w-3.5" />
            <span>Bloquear horário</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowNovo((v) => !v);
              setShowBloqueio(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            <span>Novo agendamento</span>
          </button>
        </div>
      </div>

      {/* Formulário Novo Agendamento */}
      {showNovo && (
        <form
          onSubmit={handleCriarInterno}
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-5"
        >
          <h2 className="text-sm font-bold text-zinc-950">
            Novo agendamento interno
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={novoServicoId}
              onChange={(e) => {
                setNovoServicoId(e.target.value);
                setNovaHora("");
              }}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            >
              {servicos.filter((s) => s.ativo).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome} ({formatCurrencyBRL(s.precoCentavos)})
                </option>
              ))}
            </select>
            <select
              value={novoProfId}
              onChange={(e) => {
                setNovoProfId(e.target.value);
                setNovaHora("");
              }}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            >
              {profissionais.filter((p) => p.ativo).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={novaData}
              onChange={(e) => {
                setNovaData(e.target.value);
                setNovaHora("");
              }}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <select
              value={novaHora}
              onChange={(e) => setNovaHora(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            >
              <option value="">Escolha horário livre</option>
              {slotsNovo.map((slot) => (
                <option key={slot.hora} value={slot.hora}>
                  {slot.hora}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Nome do cliente"
              value={novoClienteNome}
              onChange={(e) => setNovoClienteNome(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="tel"
              required
              placeholder="WhatsApp / Telefone"
              value={novoClienteTel}
              onChange={(e) => setNovoClienteTel(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          {novoErro && <p className="text-xs text-red-600">{novoErro}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNovo(false)}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Salvar agendamento
            </button>
          </div>
        </form>
      )}

      {/* Formulário Bloqueio */}
      {showBloqueio && (
        <form
          onSubmit={handleCriarBloqueio}
          className="space-y-4 rounded-2xl border border-zinc-300 bg-white p-5"
        >
          <h2 className="text-sm font-bold text-zinc-950">
            Bloquear horário na agenda
          </h2>
          <div className="grid gap-3 sm:grid-cols-5">
            <select
              value={bloqProfId}
              onChange={(e) => setBloqProfId(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            >
              {profissionais.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={bloqData}
              onChange={(e) => setBloqData(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="time"
              value={bloqInicio}
              onChange={(e) => setBloqInicio(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="time"
              value={bloqFim}
              onChange={(e) => setBloqFim(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Motivo (opcional)"
              value={bloqMotivo}
              onChange={(e) => setBloqMotivo(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBloqueio(false)}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700"
            >
              Fechar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-zinc-950 px-4 py-2 text-xs font-semibold text-white"
            >
              Confirmar bloqueio
            </button>
          </div>
        </form>
      )}

      {/* Filtros e Modo de Visualização */}
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex rounded-xl border border-zinc-200 bg-zinc-50 p-1">
          {(["dia", "semana", "mes"] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                viewMode === mode
                  ? "bg-blue-600 text-white"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              {mode === "dia" ? "Diária" : mode === "semana" ? "Semanal" : "Mensal"}
            </button>
          ))}
        </div>

        <div className="grid flex-1 gap-3 sm:grid-cols-3">
          <input
            type="date"
            value={dataRef}
            onChange={(e) => setDataRef(e.target.value)}
            className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
          />
          <select
            value={profFiltro}
            onChange={(e) => setProfFiltro(e.target.value)}
            className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
          >
            <option value="todos">Todos os profissionais</option>
            {profissionais.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
          <select
            value={statusFiltro}
            onChange={(e) => setStatusFiltro(e.target.value)}
            className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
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

      {/* Bloqueios ativos */}
      {bloqueios.length > 0 && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-4">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500">
            Bloqueios cadastrados
          </h2>
          <div className="flex flex-wrap gap-2">
            {bloqueios.map((b) => {
              const prof = profissionais.find((p) => p.id === b.profissionalId);
              return (
                <div
                  key={b.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs"
                >
                  <span>
                    <strong>{prof?.nome}:</strong>{" "}
                    {getDateStringFromIso(b.inicio)
                      .split("-")
                      .reverse()
                      .join("/")}{" "}
                    {formatHourFromIso(b.inicio)}–{formatHourFromIso(b.fim)} (
                    {b.motivo})
                  </span>
                  <button
                    type="button"
                    onClick={() => removerBloqueio(b.id)}
                    aria-label="Remover bloqueio"
                    className="text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Lista de Agendamentos */}
      <section className="space-y-3">
        {agendamentosFiltrados.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
            <CalendarDays className="mx-auto h-7 w-7 text-zinc-400" />
            <p className="mt-2 text-sm font-medium text-zinc-600">
              Nenhum agendamento encontrado para este período/filtro.
            </p>
          </div>
        ) : (
          agendamentosFiltrados.map((ag) => {
            const prof = profissionais.find((p) => p.id === ag.profissionalId);
            const serv = servicos.find((s) => s.id === ag.servicoId);
            const agDate = getDateStringFromIso(ag.inicio)
              .split("-")
              .reverse()
              .join("/");

            return (
              <article
                key={ag.id}
                className="rounded-2xl border border-zinc-200 bg-white p-5"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-4">
                    <div className="rounded-xl bg-zinc-100 px-3 py-2 text-center">
                      <p className="text-sm font-bold text-zinc-950">
                        {formatHourFromIso(ag.inicio)}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {agDate}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-zinc-950">
                          {ag.clienteNome}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[ag.status]}`}
                        >
                          {STATUS_LABELS[ag.status]}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-600">
                        {serv?.nome ?? "Serviço"} •{" "}
                        <span className="font-medium text-zinc-900">
                          {prof?.nome ?? "Profissional"}
                        </span>{" "}
                        • {formatCurrencyBRL(ag.valorCentavos)}
                      </p>
                      <p className="text-xs text-zinc-500">
                        WhatsApp: {ag.clienteTelefone}
                        {ag.observacoes ? ` • Obs: ${ag.observacoes}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {ag.status === "pendente" && (
                      <button
                        type="button"
                        onClick={() => atualizarStatus(ag.id, "confirmado")}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Confirmar
                      </button>
                    )}
                    {(ag.status === "pendente" ||
                      ag.status === "confirmado") && (
                      <button
                        type="button"
                        onClick={() =>
                          atualizarStatus(ag.id, "em_atendimento")
                        }
                        className="rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
                      >
                        Iniciar
                      </button>
                    )}
                    {ag.status === "em_atendimento" && (
                      <button
                        type="button"
                        onClick={() => atualizarStatus(ag.id, "concluido")}
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Concluir
                      </button>
                    )}
                    {ag.status !== "concluido" && (
                      <button
                        type="button"
                        onClick={() => {
                          setRemarcarId(remarcarId === ag.id ? null : ag.id);
                          setRemarcarData(getDateStringFromIso(ag.inicio));
                          setRemarcarHora(formatHourFromIso(ag.inicio));
                          setRemarcarErro(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Remarcar</span>
                      </button>
                    )}
                    {ag.status !== "cancelado" && ag.status !== "concluido" && (
                      <button
                        type="button"
                        onClick={() =>
                          atualizarStatus(
                            ag.id,
                            "cancelado",
                            "Cancelado pelo painel"
                          )
                        }
                        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-red-50 hover:text-red-700"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </div>

                {remarcarId === ag.id && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3">
                    <input
                      type="date"
                      value={remarcarData}
                      onChange={(e) => setRemarcarData(e.target.value)}
                      className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="time"
                      value={remarcarHora}
                      onChange={(e) => setRemarcarHora(e.target.value)}
                      className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleConfirmarRemarcacao(ag.id)}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Salvar remarcação
                    </button>
                    {remarcarErro && (
                      <span className="text-xs text-red-600">
                        {remarcarErro}
                      </span>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
